import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useFlowApiStore } from './flowApiStore';
import { useDataStore } from './dataStore';
import { useElementsStore } from './elementsStore';
import socketService from '../services/socketService';
import NodeFactory from '../logic/NodeFactory';
import { MarkerType } from '@vue-flow/core';
import changeTrackerService from '../services/changeTrackerService';
import { debounce } from '../utils';

export const useInteractionStore = defineStore('interaction', () => {
  const apiStore = useFlowApiStore();
  const elementsStore = useElementsStore();
  const dataStore = useDataStore();

  const isCommitting = ref(false);
  const lazyLoadingCounter = ref(0);

  const debouncedClearer = debounce(() => {
    lazyLoadingCounter.value = 0;
  }, 300); // Reset after 300ms of inactivity

  function startLazyLoading() {
    lazyLoadingCounter.value++;
  }

  function endLazyLoading() {
    debouncedClearer();
  }

  async function _processNewElement(newNodeData, messageType, originalInstanceType) {
    if (!newNodeData) return;

    const elementDataForBackend = { ...newNodeData, type: originalInstanceType || newNodeData.type };

    if (elementDataForBackend.instanceId) {
      delete elementDataForBackend.data;
    }

    const createdElement = await apiStore.createElement(elementDataForBackend);
    if (createdElement) {
      const finalElement = NodeFactory.create(createdElement.type, { ...newNodeData, ...createdElement }, dataStore);
      elementsStore.addNode(finalElement);
      socketService.sendMessage({ type: messageType, payload: finalElement });
    }
  }

  async function addNode(type, payload = {}) {
    const newNodeData = NodeFactory.create(type, payload, dataStore);
    await _processNewElement(newNodeData, 'nodeAdded', type);
  }

  async function addNestedNode({ type, parentId, position, data }) {
    const newNodeData = NodeFactory.create(type, {
      position,
      parentNode: parentId,
      extent: 'parent',
      data,
    }, dataStore);
    await _processNewElement(newNodeData, 'nodeAdded', type);
  }

  async function addEdge(connection) {
    const edgeDataForBackend = {
      ...connection,
      type: 'step',
      markerEnd: { type: MarkerType.ArrowClosed, color: '#ff8a80', width: 37.5, height: 37.5 },
      id: undefined,
    };
    await _processNewElement(edgeDataForBackend, 'nodeAdded');
  }

  function moveNode(node) {
    isCommitting.value = true;
    const payload = { position: node.position };
    if (node.hasOwnProperty('parentNode')) {
      payload.parentNode = node.parentNode;
    }
    if (node.hasOwnProperty('extent')) {
      payload.extent = node.extent;
    }
    changeTrackerService.addChange(node.id, payload);
  }

  function nestNode({ childId, parentId, position }) {
    // This action is now only for creating a *new* nesting relationship.
    const payload = { parentNode: parentId, extent: 'parent', position };
    isCommitting.value = true;
    changeTrackerService.addChange(childId, payload);
  }

    async function deleteElements(idsToRemove) {
    if (!idsToRemove || idsToRemove.length === 0) return;

    const { deletedIds } = await apiStore.deleteElements(idsToRemove);

    if (deletedIds && deletedIds.length > 0) {
      elementsStore.removeElementsById(deletedIds);
      socketService.sendMessage({ type: 'elementsDeleted', payload: { ids: deletedIds } });
    }
  }

  function updateNodeDimensions(update) {
    isCommitting.value = true;
    const payload = { dimensions: update.dimensions };
    if (update.position) {
      payload.position = update.position;
    }
    changeTrackerService.addChange(update.id, payload);
  }

  function updateNodeData(nodeId, data) {
    elementsStore.updateNodeData({ nodeId, data });
    isCommitting.value = true;
    changeTrackerService.addChange(nodeId, { data });
  }

  return {
    isCommitting,
    lazyLoadingCounter,
    startLazyLoading,
    endLazyLoading,
    addNode,
    addNestedNode,
    addEdge,
    moveNode,
    nestNode,
    deleteElements,
    updateNodeDimensions,
    updateNodeData,
  };
});