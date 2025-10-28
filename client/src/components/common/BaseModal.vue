<template>
  <Modal @close="$emit('close')">
    <template #header>
      <h2>{{ title }}</h2>
    </template>

    <slot></slot>

    <template #footer>
      <button v-if="isEditing" @click="$emit('delete')" class="delete-button">Удалить</button>
      <button @click="$emit('save')">Сохранить</button>
      <button @click="$emit('close')">Отмена</button>
    </template>
  </Modal>
</template>

<script setup>
import Modal from './Modal.vue';

defineProps({
  title: {
    type: String,
    required: true,
  },
  isEditing: {
    type: Boolean,
    default: false,
  },
});

defineEmits(['close', 'save', 'delete']);
</script>

<style scoped>
.delete-button {
  background-color: #ffcccc;
  border-color: #ff9999;
}

.delete-button:hover {
  background-color: #ff9999;
}
</style>
