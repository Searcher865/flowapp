<template>
  <Modal @close="clearError">
    <template #header>
      <h2>Ошибка Тест Кейса</h2>
    </template>

    <div class="modal-content">
      <p>{{ message }}</p>
    </div>

    <template #footer>
      <button @click="clearError">Закрыть</button>
    </template>
  </Modal>
</template>

<script setup>
import Modal from '../common/Modal.vue';
import { useUiStore } from '../../stores/uiStore';

const uiStore = useUiStore();

defineProps({
  message: {
    type: String,
    required: true,
  },
});

const clearError = () => {
  uiStore.testCaseError = null;
};
</script>

<style scoped>
.modal-content {
  padding: 20px;
  text-align: center;
}

p {
  font-size: 1.1rem;
  color: #dc3545;
}
</style>
