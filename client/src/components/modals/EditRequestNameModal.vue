<template>
  <BaseModal
    :title="modalTitle"
    :is-editing="isEditing"
    @save="onSave"
    @close="onClose"
    @delete="onDelete"
  >
    <div class="form-group">
      <label for="instanceName">Название:</label>
      <input type="text" id="instanceName" v-model="editedName" />
    </div>

    <div class="form-group" v-if="isRequestNameType">
      <label for="stepType">Вид шага:</label>
      <select id="stepType" v-model="editedStepType">
        <option value="">отсутствует</option>
        <option value="Предусловие">Предусловие</option>
        <option value="Постусловие">Постусловие</option>
        <option value="Основной шаг">Основной шаг</option>
      </select>
    </div>
  </BaseModal>
</template>

<script setup>
import { ref, computed, defineProps, defineEmits } from 'vue';
import BaseModal from '../common/BaseModal.vue';

const props = defineProps({
  instance: Object, // The instance object to edit
  // The type of the instance, passed from modalManager.openEditRequestNameModal
  // This is needed to differentiate between 'request-name' and 'folder'
  instanceType: {
    type: String,
    default: 'request-name', // Default to request-name if not provided
  },
});

const emits = defineEmits(['close', 'save', 'delete']);

const isEditing = computed(() => !!props.instance);
const isRequestNameType = computed(() => props.instanceType === 'request-name');

const editedName = ref(props.instance?.name || '');
const editedStepType = ref(props.instance?.data?.stepType || ''); // Initialize stepType

const modalTitle = computed(() => {
  const action = isEditing.value ? 'Редактировать' : 'Создать новый';
  const entity = isRequestNameType.value ? 'элемент' : 'папку';
  return `${action} ${entity}`;
});

const onSave = () => {
  if (editedName.value.trim()) {
    const data = { name: editedName.value.trim() };
    if (isRequestNameType.value) {
      data.data = { stepType: editedStepType.value }; // Add stepType to data object
    }
    if (isEditing.value) {
      data.id = props.instance.id;
    }
    emits('save', data);
  }
  onClose();
};

const onDelete = () => {
  if (isEditing.value && confirm('Вы уверены, что хотите удалить этот элемент?')) {
    emits('delete', props.instance.id);
  }
  onClose();
};

const onClose = () => {
  emits('close');
};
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
input[type="text"],
select { /* Add select to styling */
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}
</style>
