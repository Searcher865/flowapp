<template>
  <BaseModal
    :is-open="true"
    :title="'Edit Geometry'"
    @close="$emit('close')"
    @save="onSave"
  >
    <div class="form-group">
      <label for="node-pos-x">Coordinate X</label>
      <input type="number" id="node-pos-x" v-model.number="editableCoordinates.x" />
    </div>
    <div class="form-group">
      <label for="node-pos-y">Coordinate Y</label>
      <input type="number" id="node-pos-y" v-model.number="editableCoordinates.y" />
    </div>
    <div class="form-group">
      <label for="node-dim-w">Width</label>
      <input type="number" id="node-dim-w" v-model.number="editableDimensions.width" />
    </div>
    <div class="form-group">
      <label for="node-dim-h">Height</label>
      <input type="number" id="node-dim-h" v-model.number="editableDimensions.height" />
    </div>
  </BaseModal>
</template>

<script setup>
import { ref, watch } from 'vue';
import BaseModal from '../common/BaseModal.vue';

const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
});

const emits = defineEmits(['close', 'save']);

const editableCoordinates = ref({ x: 0, y: 0 });
const editableDimensions = ref({ width: 0, height: 0 });

watch(
  () => props.node,
  (newNode) => {
    if (newNode) {
      if (newNode.position) {
        editableCoordinates.value = { ...newNode.position };
      }
      if (newNode.dimensions) {
        editableDimensions.value = { ...newNode.dimensions };
      }
    }
  },
  { immediate: true }
);

const onSave = () => {
  emits('save', { 
    nodeId: props.node.id, 
    position: editableCoordinates.value, 
    dimensions: editableDimensions.value 
  });
};
</script>

<style scoped>
.form-group {
  margin-bottom: 1rem;
}
.form-group label {
  display: block;
  margin-bottom: 0.5rem;
}
.form-group input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 4px;
}
</style>