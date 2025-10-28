
<template>
  <Modal @close="$emit('close')">
    <template #header>
      <h3>Edit Node</h3>
    </template>
    
    <div class="form-group">
      <label for="node-label">Label</label>
      <input type="text" id="node-label" v-model="editableLabel" />
    </div>

    <template #footer>
      <button @click="$emit('close')">Cancel</button>
      <button class="save-btn" @click="save">Save</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, watch } from 'vue';
import Modal from '../common/Modal.vue';

const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['close', 'save']);

const editableLabel = ref('');

watch(() => props.node, (newNode) => {
  if (newNode && newNode.data) {
    editableLabel.value = newNode.data.label || '';
  }
}, { immediate: true });

const save = () => {
  // Emit only the new data object, not the whole node
  emit('save', { ...props.node.data, label: editableLabel.value });
};
</script>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column;
}
.form-group label {
  margin-bottom: 5px;
}
.form-group input {
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
.modal-footer button {
  padding: 8px 16px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  margin-left: 10px;
}
.modal-footer .save-btn {
  background-color: #007bff;
  color: white;
  border-color: #007bff;
}
</style>
