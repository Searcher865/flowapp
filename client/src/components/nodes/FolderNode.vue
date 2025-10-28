<template>
  <BaseNode>
    <Handle type="target" :position="Position.Left" />
    <div class="folder-node-style node-content-wrapper" :style="nodeStyle">
      <div class="icon">📁</div>
      <div class="label">{{ data.instanceName || 'Папка' }}</div>
    </div>
    <Handle type="source" :position="Position.Right" />
  </BaseNode>
</template>

<script setup>
import { computed, watch } from 'vue';
import { Handle, Position, useNode } from '@vue-flow/core';
import { NodeToolbar } from '@vue-flow/node-toolbar';
import BaseNode from './BaseNode.vue';
import { useNodeDimensions } from '../../composables/useNodeDimensions';
import { useUiStore } from '../../stores/uiStore';

const uiStore = useUiStore();
const node = useNode();

const props = defineProps({
  data: {
    type: Object,
    required: false,
  },
});

const { nodeStyle } = useNodeDimensions({}); // No initial style prop for FolderNode

const openRelatedTestCasesModal = () => {
  //console.log('Opening Related Test Cases Modal for Node ID:', node.id);
  uiStore.openRelatedTestCasesModal(node.id);
};

watch(() => props.data, (newData, oldData) => {
  //console.log(`[FolderNode ${node.id}] Data changed:`, oldData, '->', newData);
}, { deep: true });</script>

<style scoped>
/* Оставляем только уникальные стили */
.folder-node-style {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 10px 20px;
  border: 1px solid #a0a0a0;
  border-radius: 8px;
  background: #f0f0f0;
  text-align: center;
  min-width: 100px;
  box-sizing: border-box;
}
.icon {
  font-size: 2rem;
}
.label {
  margin-top: 5px;
  font-size: 0.9rem;
}


</style>