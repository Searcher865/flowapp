<template>
  <div class="custom-node">
    <div>{{ data.title }}</div>
    <Handle type="source" :position="Position.Bottom" />
    <Handle type="target" :position="Position.Top" />
  </div>
</template>

<script setup>
import { Handle, Position } from '@vue-flow/core';

defineProps(['data']);
</script>

<style scoped>
.custom-node {
  border: 1px solid #ccc;
  padding: 10px;
  border-radius: 5px;
  background: #f9f9f9;
}
</style>
