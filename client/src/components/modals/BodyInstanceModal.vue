<template>
  <BaseModal
    :title="modalTitle"
    :is-editing="isEditMode"
    @save="onSave"
    @close="onClose"
    @delete="onDelete"
  >
    <div class="form-group">
      <label for="bodyName">Название:</label>
      <input type="text" id="bodyName" v-model="bodyName" />
    </div>

    <div class="form-group">
      <label for="bodyContent">Содержимое Body:</label>
      <textarea id="bodyContent" v-model="bodyContent"></textarea>
    </div>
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
const bodyName = ref(props.instance?.name || '');
const bodyContent = ref(props.instance?.data?.content || '');

const modalTitle = computed(() => {
  return isEditMode.value ? 'Редактировать Body' : 'Создать Body';
});

const onSave = () => {
  if (bodyName.value.trim()) {
    const dataToSave = {
      name: bodyName.value.trim(),
      type: 'body',
      data: {
        content: bodyContent.value,
      },
    };
    emits('save', dataToSave);
    onClose();
  }
};

const onDelete = () => {
  if (props.instance && confirm('Вы уверены, что хотите удалить этот Body?')) {
    emits('delete', props.instance.id);
    onClose();
  }
};

const onClose = () => {
  emits('close');
};

watch(() => props.instance, (newInstance) => {
  isEditMode.value = !!newInstance;
  bodyName.value = newInstance?.name || '';
  bodyContent.value = newInstance?.data?.content || '';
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
input[type="text"],
textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}
textarea {
  min-height: 100px;
  resize: vertical;
}
</style>
