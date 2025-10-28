<template>
  <Modal @close="onClose">
    <template #header>
      <h2>Выполнение коллекции</h2>
    </template>

    <div class="modal-content">
      <h3>Выбранные тест кейсы:</h3>
      <ul class="selected-test-cases-list">
        <li v-for="testCase in selectedTestCases" :key="testCase.id">{{ testCase.name }}</li>
      </ul>

      <h3>Терминал</h3>
      <pre class="log-output">{{ logOutput }}</pre>
      <div v-if="isRunComplete" class="run-complete-message">
        <button @click="openReport">Отчет выполнения</button>
      </div>
    </div>

    <template #footer>
      <button @click="startCollectionRun" :disabled="isRunInitiated && !isRunComplete">Запустить</button>
      <button @click="stopCollectionRun" :disabled="!isRunInitiated || isRunComplete">Остановить</button>
      <button @click="onClose" :disabled="isRunInitiated && !isRunComplete">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref } from 'vue'; // Import ref
import Modal from '../common/Modal.vue';
import { useUiStore } from '../../stores/uiStore';
import { storeToRefs } from 'pinia';
import api from '../../services/api'; // Import api service
import socketService from '../../services/socketService'; // Import socket service

const uiStore = useUiStore();
const { runnerLogOutput: logOutput, isRunComplete, reportUrl, testCasesForCollectionRun: selectedTestCases } = storeToRefs(uiStore);

console.log('[RunCollectionModal] selectedTestCases:', selectedTestCases.value);

const isRunInitiated = ref(false); // New ref to track if run has started

const onClose = () => {
  if (isRunComplete.value || !isRunInitiated.value) { // Allow closing if run complete or not initiated
    uiStore.clearRunnerLog(); // Clear logs on close
    uiStore.setRunComplete(false);
    uiStore.closeRunnerModal();
  }
};

const startCollectionRun = async () => {
  if (!uiStore.activeEnvironmentId) {
    uiStore.appendRunnerLog('Ошибка: Отсутствует активное окружение. Выберите его в окне "Переменные".');
    return;
  }
  if (!socketService.socketId) {
    uiStore.appendRunnerLog('Ошибка: WebSocket не подключен. Невозможно запустить коллекцию.');
    return;
  }

  isRunInitiated.value = true;
  uiStore.clearRunnerLog(); // Clear logs before new run
  uiStore.setRunComplete(false);

  try {
    const testCaseIds = selectedTestCases.value.map(tc => tc.id);
    if (testCaseIds.length === 0) {
      uiStore.appendRunnerLog('Ошибка: Нет выбранных тест кейсов для запуска.');
      isRunInitiated.value = false;
      return;
    }

    // Export collection first
    await api.prepareNewmanCollection(testCaseIds);
    uiStore.appendRunnerLog('Коллекция для Newman успешно экспортирована.');

    // Then run the collection
    await api.runCollection(uiStore.activeEnvironmentId, uiStore.activeGlobalEnvironmentId, socketService.socketId, testCaseIds);
  } catch (err) {
    console.error('Failed to start collection run:', err);
    uiStore.appendRunnerLog(`Ошибка запуска: ${err.message}`);
    isRunInitiated.value = false; // Reset run initiation status on error
    uiStore.setRunComplete(true);
  }
};

const stopCollectionRun = async () => {
  if (!socketService.socketId) return;
  try {
    await api.stopRun(socketService.socketId);
  } catch (err) {
    console.error('Failed to stop collection run:', err);
    uiStore.appendRunnerLog(`Ошибка остановки: ${err.message}`);
  }
};

const openReport = () => {
  if (reportUrl.value) {
    window.open(import.meta.env.VITE_API_BASE_URL + '/runCollection/' + reportUrl.value, '_blank');
  }
};
</script>

<style scoped>
.modal-content {
  padding: 0;
  display: flex;
  flex-direction: column;
  height: 60vh; /* Make modal taller */
}

.selected-test-cases-list {
  list-style: none;
  padding: 15px;
  margin: 0;
  border-bottom: 1px solid #eee;
  max-height: 200px; /* Adjust as needed */
  overflow-y: auto;
}

.selected-test-cases-list li {
  margin-bottom: 5px;
  font-size: 0.9rem;
}

.log-output {
  background-color: #1e1e1e;
  color: #d4d4d4;
  padding: 15px;
  margin: 0;
  flex-grow: 1;
  overflow-y: auto; /* Add scrollbar */
  white-space: pre-wrap; /* Wrap long lines */
  word-wrap: break-word;
  font-family: monospace;
  font-size: 0.85rem;
}

.run-complete-message {
  padding: 15px;
  background-color: #f0f0f0;
  text-align: center;
  font-weight: bold;
}

code {
  background-color: #e0e0e0;
  padding: 2px 5px;
  border-radius: 4px;
}
</style>