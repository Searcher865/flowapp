<template>
  <BaseNode>
    <Handle type="target" :position="Position.Left" />
    <div ref="nodeEl" class="request-node-style node-content-wrapper" :style="nodeStyle">
      <div class="title" :style="{ fontSize: data.fontSize }">{{ data.instanceName || 'Запрос' }}</div>
      <div class="drop-zone-hint">Перетащите сюда дочерние узлы</div>
    </div>
    <Handle type="source" :position="Position.Right" />
  </BaseNode>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue';
import { Handle, Position, useNode } from '@vue-flow/core';
import { NodeToolbar } from '@vue-flow/node-toolbar';
import BaseNode from './BaseNode.vue';
import { useNodeDimensions } from '../../composables/useNodeDimensions';
import { useUiStore } from '../../stores/uiStore';

const uiStore = useUiStore();

const props = defineProps({
  data: {
    type: Object,
    required: false,
  },
});

const node = useNode();
const nodeEl = ref(null);

const { nodeStyle } = useNodeDimensions({});

const openRelatedTestCasesModal = () => {
  //console.log('Opening Related Test Cases Modal for Node ID:', node.id, 'Instance ID:', props.data.instanceId);
  uiStore.openRelatedTestCasesModal(node.id, props.data.instanceId);
};

onMounted(() => {
  //console.log('RequestNode mounted.');
  //console.log('nodeEl.value:', nodeEl.value);
  //console.log('node.id (onMounted):', node.id);
});

watch(() => props.data, (newData, oldData) => {
  //console.log(`[RequestNode ${node.id}] Data changed:`, oldData, '->', newData);
}, { deep: true });
</script>

<style scoped>
.request-node-style {
  background: #e6f7ff;
  border: 1px dashed #91d5ff;
  border-radius: 8px;
  min-width: 250px;
  min-height: 150px;
  padding: 15px;
  text-align: center;
  box-sizing: border-box;
}
.title {
  font-weight: bold;
  color: #0050b3;
}
.drop-zone-hint {
  margin-top: 10px;
  font-size: 0.8rem;
  color: #91d5ff;
}


</style>
