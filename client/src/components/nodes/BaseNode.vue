<template>
  <div class="base-node">
    <div
      v-if="uiStore.isBuildingTestCase && sequenceNumbers && sequenceNumbers.length"
      class="sequence-circles-container"
    >
      <div
        v-for="number in sequenceNumbers"
        :key="number.id"
        class="sequence-badge"
      >
        {{ number.display }}
      </div>
    </div>
    <!-- Компонент для изменения размера -->
    <NodeResizer :min-width="100" :min-height="30" />

    <!-- Точки подключения, общие для всех узлов -->
    <Handle type="target" :position="Position.Left" />

    <!-- Сюда будет вставляться уникальное содержимое каждого узла -->
    <slot></slot>

    <Handle type="source" :position="Position.Right" />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { Handle, Position, useNode } from '@vue-flow/core';
import { NodeResizer } from '@vue-flow/node-resizer';
import { useUiStore } from '../../stores/uiStore';

// Стили для NodeResizer
import '@vue-flow/node-resizer/dist/style.css';

const uiStore = useUiStore();
const node = useNode();

const sequenceNumbers = computed(() => {
  return uiStore.testCaseSequenceNumbers[node.id] || [];
});
</script>

<style scoped>
.base-node {
  width: 100%;
  height: 100%;
  position: relative;
}

.sequence-circles-container {
  position: absolute;
  top: -15px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 5px; /* Add some space between circles */
  z-index: 10;
}

.sequence-badge {
  background-color: #4CAF50; /* Green */
  color: white;
  border-radius: 6px; /* Rounded corners */
  padding: 0 8px; /* Horizontal padding */
  height: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-weight: bold;
  font-size: 0.9rem;
  white-space: nowrap; /* Ensure single line */
}
</style>
