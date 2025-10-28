import { defineStore } from 'pinia';
import { ref, nextTick } from 'vue';
import { useElementsStore } from './elementsStore';
import { useDataStore } from './dataStore';
import { useInteractionStore } from './interactionStore';
import { useFlowApiStore } from './flowApiStore';

// Helper function to check if a node is visible within the given bounds
function isNodeVisible(node, bounds) {
  if (!node.position || !node.dimensions) {
    return false;
  }
  const nodeRect = { x: node.position.x, y: node.position.y, width: node.dimensions.width, height: node.dimensions.height };
  return (
    nodeRect.x < bounds.x + bounds.width &&
    nodeRect.x + nodeRect.width > bounds.x &&
    nodeRect.y < bounds.y + bounds.height &&
    nodeRect.y + nodeRect.height > bounds.y
  );
}

function isEdgeVisible(edge, nodeMap, bounds) {
  const sourceNode = nodeMap.get(edge.source);
  const targetNode = nodeMap.get(edge.target);
  if (!sourceNode || !targetNode || !sourceNode.position || !targetNode.position) {
    return false;
  }
  const sourceRect = { x: sourceNode.position.x, y: sourceNode.position.y, width: sourceNode.dimensions?.width || 0, height: sourceNode.dimensions?.height || 0 };
  const targetRect = { x: targetNode.position.x, y: targetNode.position.y, width: targetNode.dimensions?.width || 0, height: targetNode.dimensions?.height || 0 };
  const edgeBoundingBox = { x: Math.min(sourceRect.x, targetRect.x), y: Math.min(sourceRect.y, targetRect.y) };
  edgeBoundingBox.width = Math.max(sourceRect.x + sourceRect.width, targetRect.x + targetRect.width) - edgeBoundingBox.x;
  edgeBoundingBox.height = Math.max(sourceRect.y + sourceRect.height, targetRect.y + targetRect.height) - edgeBoundingBox.y;
  return (
    edgeBoundingBox.x < bounds.x + bounds.width &&
    edgeBoundingBox.x + edgeBoundingBox.width > bounds.x &&
    edgeBoundingBox.y < bounds.y + bounds.height &&
    edgeBoundingBox.y + edgeBoundingBox.height > bounds.y
  );
}

export const useFlowOrchestratorStore = defineStore('flowOrchestrator', () => {
  const elementsStore = useElementsStore();
  const apiStore = useFlowApiStore();
  const interactionStore = useInteractionStore();
  const isLoading = ref(false);
  const loadedChildrenForNodes = new Set();

  async function initializeFlow() {
    try {
      const flow = await apiStore.findOrCreateFlow('Default Flow');
      elementsStore.setFlowId(flow._id);
      elementsStore.setElements([]);
    } catch (error) {
      console.error('Failed to initialize flow:', error);
    }
  }

  async function loadElementsByViewport(viewport, updateNodeInternals, isZoomedOut) {
    if (!elementsStore.flowId) return [];
    isLoading.value = true;
    interactionStore.startLazyLoading();
    let newElements = [];
    try {
      const fetchedElements = await apiStore.fetchElementsByViewport(elementsStore.flowId, viewport, !isZoomedOut);
      if (fetchedElements && fetchedElements.length > 0) {
        await useDataStore().fetchMissingInstances(fetchedElements);
        fetchedElements.sort((a, b) => {
          const aIsNode = 'position' in a;
          const bIsNode = 'position' in b;
          if (aIsNode && !bIsNode) return -1;
          if (!aIsNode && bIsNode) return 1;
          if (aIsNode && bIsNode) {
            if (a.parentNode && !b.parentNode) return 1;
            if (!a.parentNode && b.parentNode) return -1;
          }
          return 0;
        });
        newElements = elementsStore.addElements(fetchedElements);
      }
    } finally {
      isLoading.value = false;
      interactionStore.endLazyLoading();
    }
    return newElements;
  }

  async function loadChildren(parentId, updateNodeInternals) {
    if (loadedChildrenForNodes.has(parentId)) return false;
    interactionStore.startLazyLoading();
    try {
      const children = await apiStore.fetchChildren(parentId);
      let childrenAdded = false;
      if (children && children.length > 0) {
        await useDataStore().fetchMissingInstances(children);
        elementsStore.addElements(children);
        loadedChildrenForNodes.add(parentId);
        childrenAdded = true;
        const newChildNodeIds = children.map(child => child.id);
        if (newChildNodeIds.length > 0) {
          const fetchedEdges = await apiStore.fetchEdgesForNodes(elementsStore.flowId, newChildNodeIds);
          const edgesToLoad = fetchedEdges.filter(edge => {
            const sourceNodeExists = elementsStore.hasNode(edge.source);
            const targetNodeExists = elementsStore.hasNode(edge.target);
            return sourceNodeExists && targetNodeExists;
          });
          if (edgesToLoad.length > 0) {
            elementsStore.addElements(edgesToLoad);
            childrenAdded = true;
          }
        }
        if (childrenAdded && updateNodeInternals) {
          updateNodeInternals();
        }
      }
      return childrenAdded;
    } catch (error) {
      console.error(`Error loading children for ${parentId}:`, error);
      return false;
    } finally {
      interactionStore.endLazyLoading();
    }
  }

  async function hideOutOfViewportElements(visibleBounds) {
    interactionStore.startLazyLoading();
    try {
      const allElements = [...elementsStore.elements];
      const nodes = allElements.filter(el => el.position);
      const edges = allElements.filter(el => el.source && el.target);
      const nodeMap = new Map(nodes.map(node => [node.id, node]));
      const nodesToKeep = new Set();
      for (const node of nodes) {
        if (isNodeVisible(node, visibleBounds)) {
          nodesToKeep.add(node.id);
        }
      }
      for (const edge of edges) {
        if (isEdgeVisible(edge, nodeMap, visibleBounds)) {
          if (!nodesToKeep.has(edge.source)) {
            nodesToKeep.add(edge.source);
          }
          if (!nodesToKeep.has(edge.target)) {
            nodesToKeep.add(edge.target);
          }
        }
      }
      const nodesToRemove = new Set();
      for (const node of nodes) {
        const isCandidate = node.type === 'request' || node.type === 'folder' || !node.parentNode;
        if (isCandidate && !nodesToKeep.has(node.id)) {
          nodesToRemove.add(node.id);
        }
      }
      if (nodesToRemove.size === 0) return;
      const elementIdsToRemove = new Set(nodesToRemove);
      for (const element of allElements) {
        if (element.parentNode && nodesToRemove.has(element.parentNode)) {
          const parentNode = nodeMap.get(element.parentNode);
          if (parentNode && parentNode.type === 'request') {
            elementIdsToRemove.add(element.id);
          }
        }
      }
      for (const edge of edges) {
        if (elementIdsToRemove.has(edge.source) || elementIdsToRemove.has(edge.target)) {
          elementIdsToRemove.add(edge.id);
        }
      }
      if (elementIdsToRemove.size > 0) {
        for (const nodeId of nodesToRemove) {
          if (loadedChildrenForNodes.has(nodeId)) {
            loadedChildrenForNodes.delete(nodeId);
          }
        }
        elementsStore.removeElementsById(Array.from(elementIdsToRemove));
      }
    } finally {
      interactionStore.endLazyLoading();
    }
  }

  return {
    isLoading,
    initializeFlow,
    loadElementsByViewport,
    loadChildren,
    hideOutOfViewportElements,
  };
});