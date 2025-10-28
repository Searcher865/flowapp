import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../services/api';
import { useUiStore } from './uiStore';

export const useRelatedTestCaseTreeStore = defineStore('relatedTestCaseTree', () => {
  const nodes = ref({});
  const childrenMap = ref({});
  const isLoading = ref(false);
  const error = ref(null);
  const uiStore = useUiStore();

  const rootNodes = computed(() => {
    const rootIds = childrenMap.value['root'] || [];
    return rootIds.map(id => nodes.value[id]).filter(Boolean);
  });

  const processNodes = (nodeList, parentId = 'root') => {
    if (!nodeList || nodeList.length === 0) {
        if (!childrenMap.value[parentId]) {
            childrenMap.value[parentId] = [];
        }
        return;
    }

    const childIds = [];
    const newNodes = { ...nodes.value };
    for (const node of nodeList) {
      const nodeId = node.testcaseID ? node.testcaseID.toString() : (node._id ? node._id.toString() : null);
      if (!nodeId) continue;

      const transformedNode = {
        _id: nodeId, // Use the unique ID for the store's internal _id
        nodeId: node.testcaseID || node._id, // Use testcaseID for test cases, or _id for others
        nodeData: {
          name: node.name,
          type: node.type,
          ...(node.testcaseID && { testcaseID: node.testcaseID }), // Include testcaseID if present
        }
      };
      newNodes[transformedNode._id] = transformedNode;
      childIds.push(transformedNode._id);
    }
    nodes.value = newNodes;
    childrenMap.value[parentId] = childIds;
  };

  async function fetchRootNodes(elementId) {
    if (!elementId) {
        error.value = 'Element ID is not provided.';
        return;
    }
    isLoading.value = true;
    error.value = null;
    nodes.value = {};
    childrenMap.value = {};
    try {
      const response = await api.getTestCaseTreeForElement(elementId);
      processNodes(response.data.tree, 'root');
    } catch (e) {
      error.value = 'Не удалось загрузить дерево тест кейсов для элемента.';
      console.error(`Ошибка при загрузке дерева для элемента ${elementId}:`, e);
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchChildrenByHash(parentHash) {
    const elementId = uiStore.currentElementId;
    if (!parentHash || !elementId) {
      return Promise.resolve();
    }
    try {
      const response = await api.getTestCaseTreeChildrenForElement(elementId, parentHash);
      processNodes(response.data.children, parentHash);
    } catch (e) {
      error.value = `Не удалось загрузить дочерние узлы для ${parentHash}.`;
      console.error(`Ошибка при загрузке дочерних узлов для ${parentHash}:`, e);
      throw e;
    }
  }

  async function forceFetchChildrenByHash(parentHash) {
    const elementId = uiStore.currentElementId;
    if (!elementId) return;
    childrenMap.value[parentHash] = undefined;
    await fetchChildrenByHash(parentHash);
  }

  return {
    nodes,
    childrenMap,
    isLoading,
    error,
    rootNodes,
    fetchRootNodes,
    fetchChildrenByHash,
    forceFetchChildrenByHash,
  };
});