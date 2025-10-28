import { defineStore } from 'pinia';
import apiService from '../services/api';
import { useElementsStore } from './elementsStore';

export const useFlowApiStore = defineStore('flowApi', () => {
  const elementsStore = useElementsStore();

  async function findOrCreateFlow(name) {
    // No try/catch here, let the caller (orchestrator) handle errors.
    return await apiService.findOrCreateFlow(name);
  }

  async function fetchElementsByViewport(flowId, viewport, types) {
    try {
      return await apiService.getElementsByViewport(flowId, viewport, types);
    } catch (error) {
      console.error('Failed to fetch elements by viewport:', error);
      return [];
    }
  }

  async function fetchEdgesForNodes(flowId, nodeIds) {
    try {
      return await apiService.getEdgesForNodes(flowId, nodeIds);
    } catch (error) {
      console.error('Failed to fetch edges for nodes:', error);
      return [];
    }
  }

  async function fetchElementsOfType(flowId, types) {
    try {
      return await apiService.getElementsOfType(flowId, types);
    } catch (error) {
      console.error(`Failed to fetch elements of types ${types.join(', ')}:`, error);
      return [];
    }
  }

  async function fetchChildren(parentId) {
    try {
      return await apiService.fetchChildrenByParentId(parentId);
    } catch (error) {
      console.error(`Failed to fetch children for parent ${parentId}:`, error);
      return [];
    }
  }

  async function createElement(elementData) {
    if (!elementsStore.flowId) {
      console.error('Flow ID is not set.');
      return null;
    }
    try {
      const elementWithFlowId = { ...elementData, flowId: elementsStore.flowId };
      return await apiService.createElement(elementWithFlowId);
    } catch (error) {
      console.error('Failed to create element:', error);
      return null;
    }
  }

  async function updateElement(elementId, updateData) {
    try {
      return await apiService.updateElement(elementId, updateData);
    } catch (error) {
      console.error(`Failed to update element ${elementId}:`, error);
      return null;
    }
  }

  async function deleteElements(elementIds) {
    if (!elementIds || elementIds.length === 0) return { deletedIds: [] };
    if (!elementsStore.flowId) {
      console.error('Flow ID is not set. Cannot delete elements.');
      return { deletedIds: [] };
    }

    try {
      // Call the new bulk delete endpoint
      const result = await apiService.deleteElements(elementsStore.flowId, elementIds);
      return result || { deletedIds: [] };
    } catch (error) {
      console.error('Failed to delete elements:', error);
      return { deletedIds: [] };
    }
  }

  async function fetchElementsByTypes(types) {
    if (!elementsStore.flowId) {
      console.error('Flow ID is not set.');
      return [];
    }
    try {
      return await apiService.getElementsByTypes(elementsStore.flowId, types);
    } catch (error) {
      console.error(`Failed to fetch elements of types ${types.join(', ')}:`, error);
      return [];
    }
  }

  async function getInstance(id) {
    try {
      return await apiService.getInstance(id);
    } catch (error) {
      console.error(`Failed to fetch instance ${id}:`, error);
      return null;
    }
  }

  async function getInstances(query) {
    try {
      return await apiService.getInstances(query);
    } catch (error) {
      console.error(`Failed to fetch instances with query ${JSON.stringify(query)}:`, error);
      return [];
    }
  }

  return {
    findOrCreateFlow,
    fetchElementsByViewport,
    fetchEdgesForNodes,
    fetchElementsOfType,
    fetchChildren,
    createElement,
    updateElement,
    deleteElements,
    fetchElementsByTypes,
    getInstance,
    getInstances,
  };
});