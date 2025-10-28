import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../services/api';
import { useUiStore } from './uiStore';

export const useRelatedByInstanceTestCaseTreeStore = defineStore('relatedByInstanceTestCaseTree', () => {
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

      if (node.children && node.children.length > 0) {
        processNodes(node.children, transformedNode._id);
      }
    }
    nodes.value = newNodes;
    childrenMap.value[parentId] = childIds;
  };

  async function fetchRootNodes(instanceId) {
    if (!instanceId) {
        error.value = 'Instance ID is not provided.';
        return;
    }
    isLoading.value = true;
    error.value = null;
    nodes.value = {};
    childrenMap.value = {};
    try {
      const response = await api.getTestCaseTreeByInstance(instanceId);
      processNodes(response.data.tree, 'root');
    } catch (e) {
      error.value = 'Не удалось загрузить дерево тест кейсов для инстанса.';
      console.error(`Ошибка при загрузке дерева для инстанса ${instanceId}:`, e);
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchChildrenByHash(parentHash) {
    const instanceId = uiStore.currentInstanceId;
    if (!parentHash || !instanceId) {
      return Promise.resolve();
    }
    try {
      const response = await api.getTestCaseTreeChildrenByInstance(instanceId, parentHash);
      processNodes(response.data.children, parentHash);
    } catch (e) {
      error.value = `Не удалось загрузить дочерние узлы для ${parentHash}.`;
      console.error(`Ошибка при загрузке дочерних узлов для ${parentHash}:`, e);
      throw e;
    }
  }

  async function forceFetchChildrenByHash(parentHash) {
    const instanceId = uiStore.currentInstanceId;
    if (!instanceId) return;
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