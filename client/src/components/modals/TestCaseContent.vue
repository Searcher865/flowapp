<template>
  <div class="test-cases-content-wrapper">
    <div class="header-content" v-if="!hideHeader">
      <h2>{{ title }}</h2>
    </div>

    <div class="test-cases-container">
      <div class="create-test-case" v-if="!isEmbedded">
        <input
          type="text"
          v-model="newTestCaseName"
          placeholder="Название нового тест кейса"
          @keyup.enter="createTestCase"
        />
        <button @click="createTestCase" :disabled="!newTestCaseName.trim()">
          Создать тест кейс
        </button>
      </div>

      <div class="tree-view">
        <TestCaseTreeItem
          v-for="item in items"
          :key="item._id"
          :item="item"
          @delete="handleDelete"
          @assemble="handleAssemble"
          @duplicate="handleDuplicate"
          @edit="handleEdit"
          @select="handleSelect"
          @run-single="$emit('run-single', $event); console.log('[TestCaseContent] Re-emitting run-single', $event);"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, inject } from 'vue';
import TestCaseTreeItem from './TestCaseTreeItem.vue';
import { useDataStore } from '../../stores/dataStore';
import { useUiStore } from '../../stores/uiStore';

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  isEmbedded: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'Управление Тест Кейсами',
  },
  hideHeader: {
    type: Boolean,
    default: false,
  },
});

const emits = defineEmits(['delete', 'assemble', 'duplicate', 'edit', 'select', 'run-single']);

const dataStore = useDataStore();
const treeStore = inject('treeStore');
const uiStore = useUiStore();
const newTestCaseName = ref('');

const createTestCase = async () => {
  if (newTestCaseName.value.trim()) {
    treeStore.isProcessingTree = true; // Показать лоадер
    await dataStore.createTestCase(newTestCaseName.value.trim());
    newTestCaseName.value = '';
    // Больше не нужно вызывать forceFetchRootNodes здесь, это будет вызвано по WebSocket
  }
};

const handleDelete = (id) => {
  if (confirm('Вы уверены, что хотите удалить этот тест кейс?')) {
    treeStore.isProcessingTree = true; // Показать лоадер
    dataStore.deleteTestCase(id);
  }
};

const handleAssemble = (testCase) => {
  const idToUse = testCase.nodeData.type === 'testcase' ? testCase.nodeData.testcaseID : testCase.nodeId;
  if (uiStore.isBuildingTestCase && uiStore.currentBuildingTestCaseId === idToUse) {
    uiStore.finishBuildingTestCase();
    uiStore.generateEdgesForTestCase(idToUse);
  } else {
    uiStore.startBuildingTestCase(idToUse, testCase.nodeData.name);
  }
};

const handleDuplicate = (payload) => {
  treeStore.isProcessingTree = true;
  dataStore.duplicateTestCase(payload.id, payload.parentPathHash);
};

const handleEdit = (testCase) => {
  uiStore.openEditTestCaseModal(testCase);
};

const handleSelect = (testCase) => {
  uiStore.toggleSelectedTestCase(testCase.nodeId);
};
</script>

<style scoped>
.test-cases-content-wrapper {
  /* Add any wrapper specific styles here if needed */
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.test-cases-container {
  padding: 20px;
  min-width: 600px;
}

.create-test-case {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.create-test-case input {
  flex-grow: 1;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

.create-test-case button {
  padding: 8px 15px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.create-test-case button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.tree-view {
  border: 1px solid #eee;
  padding: 10px;
  border-radius: 4px;
}
</style>