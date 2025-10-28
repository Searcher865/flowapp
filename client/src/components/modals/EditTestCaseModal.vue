<template>
  <Modal @close="uiStore.closeEditTestCaseModal">
    <template #header>
      <h2>Редактировать Тест Кейс</h2>
    </template>

    <div class="modal-content">
      <div class="form-group">
        <label for="test-case-name">Название</label>
        <input id="test-case-name" v-model="name" type="text" />
      </div>
    </div>

    <template #footer>
      <button @click="save">Сохранить</button>
      <button @click="uiStore.closeEditTestCaseModal">Отмена</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, watch } from 'vue';
import Modal from '../common/Modal.vue';
import { useUiStore } from '../../stores/uiStore';
import { useDataStore } from '../../stores/dataStore';

const uiStore = useUiStore();
const dataStore = useDataStore();

const name = ref('');

watch(() => uiStore.editingTestCase, (testCase) => {
  if (testCase) {
    name.value = testCase.name;
  }
}, { immediate: true });

const save = async () => {
  if (uiStore.editingTestCase) {
    await dataStore.updateTestCase(uiStore.editingTestCase.id, { name: name.value });
    uiStore.closeEditTestCaseModal();
  }
};
</script>

<style scoped>
.modal-content {
  padding: 20px;
}
.form-group {
  display: flex;
  flex-direction: column;
}
.form-group label {
  margin-bottom: 8px;
}
.form-group input {
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
</style>
