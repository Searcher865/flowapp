<template>
  <Modal @close="uiStore.closeRelatedTestCasesModal">
    <template #header>
      <TestCaseRunnerHeader
        title="Связанные тест кейсы"
        :selected-test-cases-count="0"
        :is-loading="activeTreeStore.isLoading"
        :active-environment-id="uiStore.activeEnvironmentId"
        @reset="() => {}"
        @run="() => {}"
      />
    </template>

    <div class="modal-content">
      <div class="tabs">
        <button :class="{ active: activeTab === 'element' }" @click="activeTab = 'element'">
          С этим элементом
        </button>
        <button :class="{ active: activeTab === 'instance' }" @click="activeTab = 'instance'">
          По родительскому инстансу
        </button>
      </div>

      <div v-if="activeTab === 'element'" class="tab-content">
        <Loader v-if="relatedStore.isLoading" />
        <div v-else-if="relatedStore.error" class="error-message">{{ relatedStore.error }}</div>
        <TestCaseContent
          v-else-if="relatedStore.rootNodes.length > 0"
          :items="relatedStore.rootNodes"
          :isEmbedded="true"
          :hideHeader="true"
        />
        <p v-else>Тест кейсы связанные с этим элементом отсутствуют</p>
      </div>

      <div v-if="activeTab === 'instance'" class="tab-content">
        <Loader v-if="relatedByInstanceStore.isLoading" />
        <div v-else-if="relatedByInstanceStore.error" class="error-message">{{ relatedByInstanceStore.error }}</div>
        <TestCaseContent
          v-else-if="relatedByInstanceStore.rootNodes.length > 0"
          :items="relatedByInstanceStore.rootNodes"
          :isEmbedded="true"
          :hideHeader="true"
        />
        <p v-else>Тест кейсы связанные с родительским инстансом отсутствуют</p>
      </div>
    </div>

    <template #footer>
      <button @click="uiStore.closeRelatedTestCasesModal">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, onMounted, provide, watch } from 'vue';
import Modal from '../common/Modal.vue';
import Loader from '../common/Loader.vue';
import TestCaseRunnerHeader from '../common/TestCaseRunnerHeader.vue';
import TestCaseContent from './TestCaseContent.vue';
import { useUiStore } from '../../stores/uiStore';
import { useRelatedTestCaseTreeStore } from '../../stores/relatedTestCaseTreeStore';
import { useRelatedByInstanceTestCaseTreeStore } from '../../stores/relatedByInstanceTestCaseTreeStore';

const uiStore = useUiStore();
const relatedStore = useRelatedTestCaseTreeStore();
const relatedByInstanceStore = useRelatedByInstanceTestCaseTreeStore();

const activeTab = ref('element');
const activeTreeStore = ref(relatedStore); // Initialize with the default store

provide('treeStore', activeTreeStore);
console.log('[RelatedTestCasesModal] Initial activeTreeStore provided:', activeTreeStore.value);

onMounted(() => {
  if (uiStore.currentElementId) {
    relatedStore.fetchRootNodes(uiStore.currentElementId);
  }
});

watch(activeTab, (newTab) => {
  if (newTab === 'element') {
    activeTreeStore.value = relatedStore;
    console.log('[RelatedTestCasesModal] activeTreeStore changed to relatedStore:', activeTreeStore.value);
    if (uiStore.currentElementId) {
      relatedStore.fetchRootNodes(uiStore.currentElementId);
    }
  } else if (newTab === 'instance') {
    activeTreeStore.value = relatedByInstanceStore;
    console.log('[RelatedTestCasesModal] activeTreeStore changed to relatedByInstanceStore:', activeTreeStore.value);
    if (uiStore.currentInstanceId) {
      relatedByInstanceStore.fetchRootNodes(uiStore.currentInstanceId);
    }
  }
});

// Watch for changes in currentElementId and currentInstanceId to refetch data if the tab is active
watch(() => uiStore.currentElementId, (newId) => {
  if (activeTab.value === 'element' && newId) {
    relatedStore.fetchRootNodes(newId);
  }
});

watch(() => uiStore.currentInstanceId, (newId) => {
  if (activeTab.value === 'instance' && newId) {
    relatedByInstanceStore.fetchRootNodes(newId);
  }
});
</script>

<style scoped>
.modal-content {
  padding: 20px;
  min-width: 400px;
}

.tabs {
  display: flex;
  margin-bottom: 20px;
  border-bottom: 1px solid #ccc;
}

.tabs button {
  padding: 10px 15px;
  border: none;
  background-color: transparent;
  cursor: pointer;
  font-size: 1rem;
  border-bottom: 2px solid transparent;
  transition: all 0.3s ease;
}

.tabs button:hover {
  background-color: #f0f0f0;
}

.tabs button.active {
  border-bottom-color: #007bff;
  color: #007bff;
  font-weight: bold;
}

.tab-content {
  padding-top: 10px;
  max-height: 60vh;
  overflow-y: auto;
}

.error-message {
  color: red;
}
</style>