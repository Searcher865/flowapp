<template>
  <BaseModal
    :title="isEditing ? 'Редактировать Request' : 'Создать Request'"
    :is-editing="isEditing"
    @save="onSave"
    @close="$emit('close')"
    @delete="onDelete"
  >
    <div class="modal-content">
      <div class="form-group">
        <label for="node-label">Название:</label>
        <input id="node-label" type="text" v-model="editableData.name" />
      </div>
      <div class="form-group">
        <label for="node-method">Метод:</label>
        <select id="node-method" v-model="editableData.method">
          <option v-for="method in httpMethods" :key="method" :value="method">{{ method }}</option>
        </select>
      </div>
      <div class="form-group">
        <label for="node-url-papi">URL PAPI:</label>
        <input id="node-url-papi" type="text" v-model="editableData.urlPapi" />
      </div>
      <div class="form-group">
        <label for="node-url-spaapi">URL SPA API:</label>
        <input id="node-url-spaapi" type="text" v-model="editableData.urlSpaApi" />
      </div>
    </div>
  </BaseModal>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import BaseModal from '../common/BaseModal.vue';

const props = defineProps({
  instance: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close', 'save', 'delete']);

const isEditing = computed(() => !!props.instance);
const editableData = ref({});

// HTTP methods list
const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

// Initialize editableData when the instance prop changes
watch(() => props.instance, (newInstance) => {
  editableData.value = {
    name: newInstance?.name || '',
    method: newInstance?.data?.method || 'GET',
    urlPapi: newInstance?.data?.urlPapi || '',
    urlSpaApi: newInstance?.data?.urlSpaApi || '',
  };
}, { immediate: true, deep: true });

const onSave = () => {
  const dataToSave = { data: editableData.value };
  if (isEditing.value) {
    dataToSave.id = props.instance.id;
  }
  emit('save', dataToSave);
};

const onDelete = () => {
  if (isEditing.value && confirm('Вы уверены, что хотите удалить этот элемент?')) {
    emit('delete', props.instance.id);
  }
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
</style>
