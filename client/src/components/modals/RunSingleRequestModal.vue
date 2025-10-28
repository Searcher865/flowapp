<template>
  <Modal @close="uiStore.closeSingleRunModal" :zIndex="uiStore.singleRunModalZIndex">
    <template #header>
      <h2>Запуск одного запроса</h2>
    </template>

    <div class="modal-content">
      <div v-if="!requestData" class="loading">Загрузка данных...</div>
      <div v-else class="request-details">
        <div class="detail-item"><strong>Название:</strong> {{ requestData.name }}</div>
        <div class="detail-item"><strong>Метод:</strong> {{ requestData.request.method }}</div>
        <div class="detail-item"><strong>URL:</strong> {{ requestData.request.url.raw }}</div>
        
        <div class="detail-item" v-if="requestData.request.header.length > 0">
          <strong>Headers:</strong>
          <pre>{{ formatHeaders(requestData.request.header) }}</pre>
        </div>

        <div class="detail-item" v-if="requestData.request.body">
          <strong>Body:</strong>
          <pre>{{ requestData.request.body.raw }}</pre>
        </div>

        <div class="detail-item" v-for="event in requestData.event" :key="event.listen">
          <strong>{{ event.listen === 'prerequest' ? 'Pre-request Script' : 'Test Script' }}:</strong>
          <pre>{{ event.script.exec.join('\n') }}</pre>
        </div>
      </div>

      <h3>Терминал</h3>

      <div class="cli-output">
        <pre>{{ runnerLogOutput }}</pre>
      </div>

      <div v-if="isRunComplete" class="run-complete-message">
        <button @click="openReport">Отчет выполнения</button>
      </div>
    </div>

    <template #footer>
      <button @click="runRequest" :disabled="!requestData || isRunning">{{ isRunning ? 'Выполнение...' : 'RUN' }}</button>
      <button @click="stopRequest" :disabled="!isRunning">Остановить</button>
      <button @click="uiStore.closeSingleRunModal" :disabled="isRunning">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import { computed } from 'vue';
import { useUiStore } from '../../stores/uiStore';
import { storeToRefs } from 'pinia';
import Modal from '../common/Modal.vue';
import api from '../../services/api';
import socketService from '../../services/socketService';

const uiStore = useUiStore();
const { singleRunRequestData: requestData, runnerLogOutput, isRunComplete, reportUrl } = storeToRefs(uiStore);

const isRunning = computed(() => runnerLogOutput.value !== '' && !isRunComplete.value);

const formatHeaders = (headers) => {
  return headers.map(h => `${h.key}: ${h.value}`).join('\n');
};

const runRequest = () => {
  if (requestData.value) {
    uiStore.executeSingleRun();
  }
};

const stopRequest = async () => {
  if (!socketService.socketId) return;
  try {
    await api.stopRun(socketService.socketId);
  } catch (err) {
    console.error('Failed to stop single request run:', err);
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
  display: flex;
  flex-direction: column;
  height: 70vh;
  width: 60vw;
}
.request-details {
  padding: 15px;
  border-bottom: 1px solid #ccc;
  /* max-height and overflow-y removed */
}
.detail-item {
  margin-bottom: 10px;
}
.detail-item strong {
  display: block;
  margin-bottom: 4px;
}
pre {
  background-color: #f4f4f4;
  padding: 10px;
  border-radius: 4px;
  white-space: pre-wrap;
  word-wrap: break-word;
  margin: 0;
}
.cli-output pre {
  background-color: black; /* Use a more definitive black */
  color: white; /* Use a more definitive white */
  padding: 15px;
  font-family: monospace;
  white-space: pre-wrap;
  word-wrap: break-word;
}
.loading {
  padding: 20px;
  text-align: center;
}

.run-complete-message {
  padding: 15px;
  background-color: #f0f0f0;
  text-align: center;
  font-weight: bold;
}
</style>