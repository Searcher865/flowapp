import { defineStore } from 'pinia';
import { ref, reactive } from 'vue';
import { applyNodeChanges, applyEdgeChanges } from '@vue-flow/core';
import NodeFactory from '../logic/NodeFactory';
import changeTrackerService from '../services/changeTrackerService';
import apiService from '../services/api';
import { useDataStore } from './dataStore';
import { useUiStore } from './uiStore';

export const useElementsStore = defineStore('elements', () => {
  const elements = ref([]);
  const flowId = ref(null);

  const setFlowId = (id) => {
    flowId.value = id;
  };

  const setElements = (serverElements) => {
    // Sort elements to ensure parents are processed before children
    serverElements.sort((a, b) => {
      if (!a.parentNode && b.parentNode) return -1;
      if (a.parentNode && !b.parentNode) return 1;
      return 0;
    });

    elements.value = [];
    addElements(serverElements);
  };

  function addElements(serverElements) {
    if (!serverElements || serverElements.length === 0) return [];

    const dataStore = useDataStore();
    const uiStore = useUiStore();
    const elementsToAdd = [];

    serverElements.forEach(serverEl => {
      const localEl = elements.value.find(e => e.id === serverEl.id);

      if (localEl) {
        if (changeTrackerService.hasPendingChange(localEl.id)) {
          // Do nothing if pending changes
        } else {
          const index = elements.value.findIndex(e => e.id === localEl.id);
          if (index !== -1) {
            elements.value[index] = { ...serverEl };
          }
          if (localEl.enrichData) {
            localEl.enrichData(dataStore);
          }
        }
      } else {
        elementsToAdd.push(serverEl);
      }
    });

    if (elementsToAdd.length > 0) {
      const processedElements = elementsToAdd.map(el => NodeFactory.create(el.type, el, dataStore));
      
      processedElements.forEach(el => {
        if (el.source && el.target && uiStore.highlightedEdgeIds.includes(el.id)) {
          el.animated = true;
          el.style = { stroke: 'hotpink', strokeDasharray: '5, 5' };
        }
      });

      elements.value.push(...processedElements.filter(Boolean));
      return processedElements.filter(Boolean);
    }

    return [];
  }

  function addNode(node) {
    if (elements.value.some(el => el.id === node.id)) return;

    const dataStore = useDataStore();
    const finalNode = NodeFactory.create(node.type, node, dataStore);
    if (!finalNode) return;

    if (finalNode.parentNode && finalNode.position) {
      const parent = elements.value.find(p => p.id === finalNode.parentNode);
      if (parent && parent.position) {
        finalNode.position = { x: finalNode.position.x - parent.position.x, y: finalNode.position.y - parent.position.y };
      }
    }
    elements.value.push(finalNode);
  }

  function removeElementsById(ids) {
    if (!ids) return;
    elements.value = elements.value.filter(el => !ids.includes(el.id));
  }

  function updateNodeDimensions({ nodeId, dimensions, position }) {
    const node = elements.value.find(el => el.id === nodeId);
    if (node) {
      if (dimensions) node.dimensions = reactive(dimensions);
      if (position) node.position = reactive(position);
    }
  }

  function updateNodeData({ nodeId, data }) {
    const node = elements.value.find(el => el.id === nodeId);
    if (node) {
      node.data = Object.assign({}, node.data, data);
    }
  }

  function hasNode(nodeId) {
    return elements.value.some(el => el.id === nodeId);
  }

  function applyChanges(changes, isNode) {
    const changedElements = isNode ? applyNodeChanges(changes, elements.value) : applyEdgeChanges(changes, elements.value);
    elements.value = changedElements;
  }

  async function fetchAllElements() {
    if (!flowId.value) return;
    try {
      const serverElements = await apiService.getAllElements(flowId.value);
      setElements(serverElements);
    } catch (error) {
      console.error('Failed to fetch all elements:', error);
    }
  }

  function getElementById(id) {
    return elements.value.find(el => el.id === id);
  }

  function elementUpdated(payload) {
    const { id, ...data } = payload;
    const element = elements.value.find(el => el.id === id);
    if (element) {
      if (data.position) {
        element.position = reactive(data.position);
        delete data.position;
      } 
      if (data.dimensions) {
        element.dimensions = reactive(data.dimensions);
        delete data.dimensions;
      }
      Object.assign(element, data);
    }
  }

  function updateDescendantNames(parentId, dataStore) {
    // TODO: Implement this function
    console.warn('updateDescendantNames is not implemented yet.');
  }

  function updateElementDataFromInstance(instance) {
    elements.value.forEach(el => {
      if (el.instanceId === instance.id) {
        el.data.instanceName = instance.name;
        // You might need to update other data properties as well
      }
    });
  }

  return {
    elements,
    flowId,
    setFlowId,
    setElements,
    addElements,
    addNode,
    removeElementsById,
    updateNodeDimensions,
    updateNodeData,
    hasNode,
    applyChanges,
    fetchAllElements,
    getElementById,
    elementUpdated,
    updateElementDataFromInstance,
    updateDescendantNames,
  };
});
