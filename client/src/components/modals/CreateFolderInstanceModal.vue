
<template>
  <Modal @close="$emit('close')">
    <template #header>
      <h2>{{ isEditMode ? 'Редактировать' : 'Создать' }} Folder</h2>
    </template>

    <div class="modal-content">
      <div class="form-group">
        <label for="instance-name">Название:</label>
        <input id="instance-name" type="text" v-model="editableData.name" />
      </div>
    </div>

    <template #footer>
      <button @click="$emit('close')">Отменить</button>
      <button @click="onSave" class="save-button">Сохранить</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import Modal from '../common/Modal.vue';

const props = defineProps({
  instance: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close', 'save']);

const editableData = ref({});

const isEditMode = computed(() => !!props.instance);

watch(() => props.instance, (newInstance) => {
  if (newInstance) {
    editableData.value = {
      id: newInstance.id,
      name: newInstance.name || '',
    };
  } else {
    editableData.value = {
      name: '',
    };
  }
}, { immediate: true, deep: true });

const onSave = () => {
  emit('save', editableData.value);
};
</script>

<style scoped>
.modal-content {
  padding: 20px;
  min-width: 400px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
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
</style>
