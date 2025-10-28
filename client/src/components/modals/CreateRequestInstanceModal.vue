
<template>
  <Modal @close="$emit('close')">
    <template #header>
      <h2>{{ isEditMode ? 'Редактировать' : 'Создать' }} Request</h2>
    </template>

    <div class="modal-content">
      <div class="form-group">
        <label for="instance-name">Название:</label>
        <input id="instance-name" type="text" v-model="editableData.name" />
      </div>
      <div class="form-group">
        <label for="instance-method">Метод:</label>
        <select id="instance-method" v-model="editableData.method">
          <option v-for="method in httpMethods" :key="method" :value="method">{{ method }}</option>
        </select>
      </div>
      <div class="form-group">
        <label for="instance-url-papi">URL PAPI:</label>
        <input id="instance-url-papi" type="text" v-model="editableData.urlPapi" />
      </div>
      <div class="form-group">
        <label for="instance-url-spaapi">URL SPA API:</label>
        <input id="instance-url-spaapi" type="text" v-model="editableData.urlSpaApi" />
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

const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

watch(() => props.instance, (newInstance) => {
  if (newInstance) {
    editableData.value = {
      id: newInstance.id,
      name: newInstance.name || '',
      method: newInstance.data?.method || 'GET',
      urlPapi: newInstance.data?.urlPapi || '',
      urlSpaApi: newInstance.data?.urlSpaApi || '',
    };
  } else {
    editableData.value = {
      name: '',
      method: 'GET',
      urlPapi: '',
      urlSpaApi: '',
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

.form-group input,
.form-group select {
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
