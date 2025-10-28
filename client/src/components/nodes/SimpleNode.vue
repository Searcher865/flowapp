<template>
  <BaseNode>
    <Handle type="target" :position="Position.Left" />
    <div class="simple-node-style node-content-wrapper" :style="nodeStyle">
      <div class="node-type">{{ props.data.typeLabel }}</div>
      <div class="node-name">{{ props.data.instanceName }}</div>
    </div>
    <Handle type="source" :position="Position.Right" />
  </BaseNode>
</template>

<script setup>
import { computed, watch } from 'vue';
import { Handle, Position } from '@vue-flow/core';
import BaseNode from './BaseNode.vue';
import { useNodeDimensions } from '../../composables/useNodeDimensions';
import { useNode } from '@vue-flow/core';

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
});

const node = useNode();

const { nodeStyle } = useNodeDimensions(props.data.style || {});

watch(() => props.data, (newData, oldData) => {
  //console.log(`[SimpleNode ${node.id}] Data changed:`, oldData, '->', newData);
}, { deep: true });
</script>

<style scoped>
.simple-node-style {
  padding: 10px 15px;
  border: 1px solid #ccc;
  background: #fff;
  border-radius: 4px;
  display: flex;
  flex-direction: column; /* Arrange items vertically */
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  text-align: center;
}

.node-type {
  font-size: 0.8em;
  font-weight: bold;
  color: #666;
}

.node-name {
  font-size: 1em;
  margin-top: 4px;
}
</style>
