<template>
  <div class="entity-menu">
    <ul>
      <template v-for="(entity, index) in entities" :key="entity.type">
        <hr v-if="entity.type === 'request-name'" />
        <li @click="$emit('add-entity', entity.type)">{{ entity.label }}</li>
      </template>
    </ul>
  </div>
</template>

<script setup>
import { entities } from '../../config/entities';

defineEmits(['add-entity']);
</script>

<style scoped>
.entity-menu {
  position: absolute;
  top: 100%;
  left: 0;
  background-color: white;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  padding: 0;
  margin-top: 5px;
}
ul {
  list-style: none;
  margin: 0;
  padding: 5px 0;
}
li {
  padding: 8px 20px;
  cursor: pointer;
}
li:hover {
  background-color: #f1f1f1;
}
hr {
  margin: 5px 0;
  border: none;
  border-top: 1px solid #eee;
}
</style>