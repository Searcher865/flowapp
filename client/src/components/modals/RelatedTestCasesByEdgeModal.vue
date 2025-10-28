<template>
  <Modal @close="uiStore.closeRelatedTestCasesByEdgeModal">
    <template #header>
      <h2>Тест кейсы для этой линии</h2>
    </template>

    <div class="modal-content">
      <Loader v-if="isLoading" />
      <div v-else-if="error" class="error-message">{{ error }}</div>
      <ul v-else-if="testCases.length > 0">
        <li v-for="testCase in testCases" :key="testCase._id">{{ testCase.name }}</li>
      </ul>
      <p v-else>Нет тест кейсов для этой линии.</p>
    </div>

    <template #footer>
      <button @click="uiStore.closeRelatedTestCasesByEdgeModal">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import Modal from '../common/Modal.vue';
import Loader from '../common/Loader.vue';
import { useUiStore } from '../../stores/uiStore';
import api from '../../services/api';

const uiStore = useUiStore();
const testCases = ref([]);
const isLoading = ref(false);
const error = ref(null);

onMounted(async () => {
  if (uiStore.selectedEdgeId) {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await api.getTestCasesByEdgeId(uiStore.selectedEdgeId);
      testCases.value = response.data.testCases;
    } catch (e) {
      error.value = 'Failed to fetch test cases.';
      console.error(e);
    } finally {
      isLoading.value = false;
    }
  }
});
</script>

<style scoped>
.modal-content {
  padding: 20px;
  min-width: 400px;
}
.error-message {
  color: red;
}
ul {
  list-style-type: none;
  padding: 0;
}
li {
  padding: 8px 0;
  border-bottom: 1px solid #eee;
}
</style>
