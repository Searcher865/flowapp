import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../services/api';
import { useElementsStore } from './elementsStore';
import socketService from '../services/socketService';

export const useTestCaseTreeStore = defineStore('testCaseTree', () => {
  const nodes = ref({});
  const childrenMap = ref({});
  const isLoading = ref(false);
  const isProcessingTree = ref(false);
  const error = ref(null);
  const loadingHashes = ref(new Set());

  const rootNodes = computed(() => {
    console.log('[testCaseTreeStore] Computed rootNodes. childrenMap.root:', childrenMap.value.root, 'nodes:', nodes.value);
    const rootIds = childrenMap.value['root'] || [];
    return rootIds.map(id => nodes.value[id]).filter(Boolean);
  });

  const processNodes = (nodeList, parentId = 'root') => {
    console.log(`[testCaseTreeStore] processNodes called for parentId: ${parentId}, nodeList:`, nodeList);
    if (!nodeList || nodeList.length === 0) {
        if (!childrenMap.value[parentId]) {
            childrenMap.value[parentId] = [];
        }
        console.log(`[testCaseTreeStore] No nodeList or empty for parentId: ${parentId}`);
        return;
    }

    const childIds = [];
    const newNodes = { ...nodes.value }; // Create a new object to ensure reactivity
    for (const node of nodeList) {
      newNodes[node._id] = node;
      childIds.push(node._id);
      console.log(`[testCaseTreeStore] Processed node: ${node.nodeData.name} (${node._id})`);
    }
    nodes.value = newNodes; // Assign the new object
    childrenMap.value[parentId] = childIds;
    console.log(`[testCaseTreeStore] childrenMap[${parentId}] updated:`, childrenMap.value[parentId]);
    console.log(`[testCaseTreeStore] nodes.value updated. Total nodes:`, Object.keys(nodes.value).length);
  };

  async function fetchRootNodes() {
    console.log('[testCaseTreeStore] fetchRootNodes called.');
    if (childrenMap.value['root'] || isLoading.value) {
      console.log('[testCaseTreeStore] fetchRootNodes: Guard condition met, returning.');
      return;
    }
    isLoading.value = true;
    error.value = null;
    try {
      const response = await api.getTestCaseTreeRoots();
      console.log('[testCaseTreeStore] fetchRootNodes: API response:', response.data.elements);
      processNodes(response.data.elements, 'root');
    } catch (e) {
      error.value = 'Не удалось загрузить корневые узлы дерева.';
      console.error('[testCaseTreeStore] Ошибка при загрузке корневых узлов:', e);
    } finally {
      isLoading.value = false;
      console.log('[testCaseTreeStore] fetchRootNodes: Finished.');
    }
  }

  async function forceFetchRootNodes() {
    console.log('[testCaseTreeStore] forceFetchRootNodes called.');
    childrenMap.value['root'] = undefined;
    await fetchRootNodes();
    isProcessingTree.value = false; // Hide loader when done
    console.log('[testCaseTreeStore] forceFetchRootNodes: Finished.');
  }

  async function fetchChildrenByHash(parentHash) {
    if (loadingHashes.value.has(parentHash)) {
      console.log(`[testCaseTreeStore] fetchChildrenByHash: Already fetching for ${parentHash}, returning.`);
      return;
    }
    console.log(`[testCaseTreeStore] fetchChildrenByHash called for parentHash: ${parentHash}`);
    if (!parentHash) {
      console.log('[testCaseTreeStore] fetchChildrenByHash: No parentHash, returning.');
      return Promise.resolve();
    }
    
    loadingHashes.value.add(parentHash);
    try {
      const response = await api.getTestCaseTreeChildrenByHash(parentHash);
      console.log(`[testCaseTreeStore] fetchChildrenByHash: API response for ${parentHash}:`, response.data.elements);
      processNodes(response.data.elements, parentHash);
    } catch (e) {
      error.value = `Не удалось загрузить дочерние узлы для ${parentHash}.`;
      console.error(`[testCaseTreeStore] Ошибка при загрузке дочерних узлов для ${parentHash}:`, e);
      // Re-throw the error so the component knows the fetch failed
      throw e;
    } finally {
      loadingHashes.value.delete(parentHash);
    }
    console.log(`[testCaseTreeStore] fetchChildrenByHash: Finished for ${parentHash}.`);
  }

  async function forceFetchChildrenByHash(parentHash) {
    console.log(`[testCaseTreeStore] forceFetchChildrenByHash called for parentHash: ${parentHash}`);
    childrenMap.value[parentHash] = undefined;
    await fetchChildrenByHash(parentHash);
    console.log(`[testCaseTreeStore] forceFetchChildrenByHash: Finished for ${parentHash}.`);
  }

  // Listen for WebSocket messages
  socketService.on(message => {
    if (message.type === 'treeProcessingComplete') {
      console.log('[testCaseTreeStore] WebSocket: treeProcessingComplete received.');
      forceFetchRootNodes();
    }
  });

  function markNodeAsDeleted(nodeId) {
    const node = Object.values(nodes.value).find(n => n.nodeId === nodeId);
    if (node) {
      nodes.value[node._id].isDeleted = true;
    }
  }

  function updateNodeName(testCaseId, newName) {
    const node = Object.values(nodes.value).find(n => n.nodeData.testcaseID === testCaseId);
    if (node) {
      nodes.value[node._id].nodeData.name = newName;
    }
  }

  return {
    nodes,
    childrenMap,
    isLoading,
    isProcessingTree,
    error,
    rootNodes,
    fetchRootNodes,
    forceFetchRootNodes,
    fetchChildrenByHash,
    forceFetchChildrenByHash,
    markNodeAsDeleted,
    updateNodeName,
  };
});
