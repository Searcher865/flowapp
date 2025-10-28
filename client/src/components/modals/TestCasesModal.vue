<template>
  <Modal @close="uiStore.closeAllModals">
    <template #header>
      <TestCaseRunnerHeader
        title="Управление Тест Кейсами"
        :selected-test-cases-count="uiStore.selectedTestCasesForRun.length"
        :is-loading="treeStore.isLoading"
        :active-environment-id="uiStore.activeEnvironmentId"
        @reset="resetSelectedTestCases"
        @run="runCollection"
        @export="exportCollection"
        @exportPostman="exportPostmanCollection"
      />
    </template>

    <Loader v-if="treeStore.isLoading || treeStore.isProcessingTree" />
    <div v-else-if="treeStore.error" class="error-message">{{ treeStore.error }}</div>
    <TestCaseContent
      v-else
      :items="treeStore.rootNodes"
      :isEmbedded="false"
      title="Управление Тест Кейсами"
      :hideHeader="true"
      @run-single="uiStore.prepareAndOpenSingleRunModal($event); console.log('[TestCasesModal] Calling prepareAndOpenSingleRunModal', $event);"
    />

    <RunSingleRequestModal v-if="uiStore.isSingleRunModalOpen" />

    <template #footer>
      <button @click="uiStore.closeAllModals">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import { onMounted, provide, ref } from 'vue';
import Modal from '../common/Modal.vue';
import Loader from '../common/Loader.vue';
import TestCaseRunnerHeader from '../common/TestCaseRunnerHeader.vue';
import TestCaseContent from './TestCaseContent.vue';
import { useUiStore } from '../../stores/uiStore';
import { useTestCaseTreeStore } from '../../stores/testCaseTreeStore';
import api from '../../services/api';

const uiStore = useUiStore();
const treeStore = ref(useTestCaseTreeStore());
provide('treeStore', treeStore);

// Загружаем данные при монтировании компонента.
// Действие fetchLevelZero в хранилище имеет встроенную защиту от повторных запросов.
onMounted(() => {
  treeStore.value.forceFetchRootNodes();
});

const resetSelectedTestCases = () => {
  uiStore.clearSelectedTestCasesForRun();
};

const collectTestCaseIds = (items) => {
  let ids = [];
  for (const item of items) {
    if (item.nodeData.type === 'testcase') {
      ids.push(item.nodeId);
    }
    if (item.children && item.children.length > 0) {
      ids = ids.concat(collectTestCaseIds(item.children));
    }
  }
  return ids;
};

const getTestCasesToProcess = () => {
  let testCaseIdsToProcess = [];
  if (uiStore.selectedTestCasesForRun.length === 0) {
    testCaseIdsToProcess = collectTestCaseIds(treeStore.rootNodes);
  } else {
    testCaseIdsToProcess = uiStore.selectedTestCasesForRun;
  }
  return testCaseIdsToProcess;
};

const exportCollection = async () => {
  if (!uiStore.activeEnvironmentId) {
    alert('Пожалуйста, выберите активное окружение в окне "Переменные".');
    return;
  }

  const testCaseIdsToExport = getTestCasesToProcess();

  try {
    const response = await api.prepareNewmanCollection(testCaseIdsToExport, uiStore.activeEnvironmentId, 'download');

    const data = response;
    const filename = `newman_collection_${Date.now()}.json`;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert('Коллекция успешно экспортирована!');
  } catch (error) {
    console.error('Ошибка при экспорте коллекции:', error);
    alert('Не удалось экспортировать коллекцию.');
  }
};

const exportPostmanCollection = async () => {
  try {
    const collection = await api.getPostmanCollectionForDownload();
    const dataStr = JSON.stringify(collection, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'collection.postman_collection.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    alert('Postman коллекция успешно экспортирована!');
  } catch (error) {
    console.error('Ошибка при экспорте Postman коллекции:', error);
    alert('Не удалось экспортировать Postman коллекцию.');
  }
};

const runCollection = async () => {
  if (!uiStore.activeEnvironmentId) {
    alert('Пожалуйста, выберите активное окружение в окне "Переменные".');
    return;
  }

  const testCaseIdsToRun = getTestCasesToProcess();

  // Now, get the full test case objects with their paths from treeStore.nodes
  const selectedTestCasesWithPaths = testCaseIdsToRun.map(testCaseNodeId => {
    const node = Object.values(treeStore.value.nodes).find(n => n.nodeId === testCaseNodeId);
    
    if (node && node.nodeData.type === 'testcase') {
      return {
        id: node.nodeId,
        name: node.nodeData.name,
        fullPath: node.fullPath
      };
    }
    return null;
  }).filter(Boolean);

  uiStore.openRunnerModal(selectedTestCasesWithPaths);
  console.log('[TestCasesModal] Passing to openRunnerModal:', selectedTestCasesWithPaths);
};
</script>

<style scoped>
</style>