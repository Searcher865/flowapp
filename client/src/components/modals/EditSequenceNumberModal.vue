<template>
  <Modal @close="$emit('close')">
    <template #header>
      <h2>Редактировать Порядковый Номер</h2>
    </template>

    <div class="modal-content">
      <div class="form-group">
        <label>Текущий номер:</label>
        <p>{{ currentNumber }}</p>
      </div>
      <div class="form-group">
        <label for="new-number-input">Новый номер:</label>
        <input
          id="new-number-input"
          type="number"
          v-model.number="newNumber"
          min="1"
          @keyup.enter="onSave"
        />
      </div>
    </div>

    <template #footer>
      <button @click="$emit('close')">Отменить</button>
      <button @click="onSave" :disabled="!isSaveEnabled" class="save-button">Сохранить</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, computed } from 'vue';
import Modal from '../common/Modal.vue';

const props = defineProps({
  currentNumber: {
    type: Number,
    required: true,
  },
});

const emit = defineEmits(['close', 'save']);

const newNumber = ref(props.currentNumber);

const isSaveEnabled = computed(() => {
  return typeof newNumber.value === 'number' && newNumber.value >= 1 && newNumber.value !== props.currentNumber;
});

const onSave = () => {
  if (isSaveEnabled.value) {
    emit('save', { oldNumber: props.currentNumber, newNumber: newNumber.value });
  }
};
</script>

<style scoped>
.modal-content {
  padding: 20px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.form-group p {
  margin: 0;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  background-color: #f9f9f9;
}

.form-group input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}

.save-button {
  background-color: #007bff;
  color: white;
  border: none;
}

.save-button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}
</style>
