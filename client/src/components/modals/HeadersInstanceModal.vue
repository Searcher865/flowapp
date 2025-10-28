<template>
  <BaseModal
    :title="modalTitle"
    :is-editing="isEditMode"
    @save="onSave"
    @close="onClose"
    @delete="onDelete"
  >
    <div class="form-group">
      <label for="headerName">Название:</label>
      <input type="text" id="headerName" v-model="headerName" />
    </div>

    <h3>Заголовки:</h3>
    <div class="headers-table">
      <div class="table-header">
        <div class="header-cell">Ключ</div>
        <div class="header-cell">Значение</div>
        <div class="header-cell"></div>
      </div>
      <div v-for="(header, index) in headers" :key="index" class="table-row">
        <input type="text" v-model="header.key" placeholder="Ключ" class="cell-input" />
        <input type="text" v-model="header.value" placeholder="Значение" class="cell-input" />
        <button @click="removeHeader(index)" class="delete-button">-</button>
      </div>
    </div>
    <button @click="addHeader">Добавить заголовок</button>
  </BaseModal>
</template>

<script setup>
import { ref, computed, defineProps, defineEmits, watch } from 'vue';
import BaseModal from '../common/BaseModal.vue';

const props = defineProps({
  instance: Object, // The instance object if in edit mode
});

const emits = defineEmits(['close', 'save', 'delete']);

const isEditMode = ref(!!props.instance);
const headerName = ref(props.instance?.name || '');
const headers = ref(props.instance?.data?.headers || [{ key: '', value: '' }]);

const modalTitle = computed(() => {
  return isEditMode.value ? 'Редактировать Заголовки' : 'Создать Заголовки';
});

const addHeader = () => {
  headers.value.push({ key: '', value: '' });
};

const removeHeader = (index) => {
  headers.value.splice(index, 1);
};

const onSave = () => {
  if (headerName.value.trim()) {
    const dataToSave = {
      name: headerName.value.trim(),
      type: 'headers',
      data: {
        headers: headers.value.filter(h => h.key.trim() !== ''), // Filter out empty keys
      },
    };
    emits('save', dataToSave);
    onClose();
  }
};

const onDelete = () => {
  if (props.instance && confirm('Вы уверены, что хотите удалить этот набор заголовков?')) {
    emits('delete', props.instance.id);
    onClose();
  }
};

const onClose = () => {
  emits('close');
};

watch(() => props.instance, (newInstance) => {
  isEditMode.value = !!newInstance;
  headerName.value = newInstance?.name || '';
  headers.value = newInstance?.data?.headers || [{ key: '', value: '' }];
});
</script>

<style scoped>
.form-group {
  margin-bottom: 15px;
}
label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}
input[type="text"] {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}

h3 {
  margin-top: 20px;
  margin-bottom: 10px;
}

.headers-table {
  border: 1px solid #eee;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 10px;
}

.table-header,
.table-row {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 10px;
  padding: 8px;
  border-bottom: 1px solid #eee;
}

.table-header {
  background-color: #f0f0f0;
  font-weight: bold;
}

.table-row:last-child {
  border-bottom: none;
}

.cell-input {
  width: 100%;
  padding: 6px;
  border: 1px solid #ddd;
  border-radius: 3px;
}

.delete-button {
  background-color: #ffcccc;
  border-color: #ff9999;
  padding: 6px 10px;
  border-radius: 4px;
  cursor: pointer;
}

.delete-button:hover {
  background-color: #ff9999;
}
</style>
