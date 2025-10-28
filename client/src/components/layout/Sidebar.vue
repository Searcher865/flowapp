<template>
  <aside>
    <div class="description">You can drag these nodes to the pane.</div>
    <div class="nodes">
      <div 
        v-for="element in uiStore.sidebarElements" 
        :key="element.id" 
        class="node-item" 
        :draggable="true" 
        @dragstart="onDragStart($event, element.type, element.id, element.data)"
      >
        {{ element.icon }} {{ element.label }}
      </div>
    </div>
  </aside>
</template>

<script setup>
import useDragAndDrop from '../../composables/useDragAndDrop';
import { useUiStore } from '../../stores/uiStore';

const { onDragStart } = useDragAndDrop();
const uiStore = useUiStore();
</script>

<style scoped>
aside {
  width: 20%;
  max-width: 250px;
  border-right: 1px solid #ccc;
  padding: 15px 10px;
  background: #f7f7f7;
  box-shadow: 0 0 10px rgba(0,0,0,0.1);
  overflow-y: auto; /* Add scroll for many entities */
}
.description {
  margin-bottom: 15px;
  color: #777;
  font-size: 0.9em;
  text-align: center;
}
.nodes > .node-item {
  padding: 10px 15px;
  margin-bottom: 10px;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: grab;
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
  display: flex;
  align-items: center;
  gap: 10px;
  transition: background-color 0.2s, box-shadow 0.2s;
}
.node-item:hover {
  background-color: #f0f8ff;
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}
.node-item:active {
  cursor: grabbing;
  background-color: #e6f7ff;
}
</style>