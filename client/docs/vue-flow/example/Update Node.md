Update Node
Updating internal node data is simple. After initializing your elements and parsing them into either GraphNode or GraphEdge Vue Flow will emit the changes back into your initial ref.

That means you can manipulate any property of your original nodes, and it will trigger changes in the graph.

You can of course also access the nodes directly from the state and change their properties from there.

App.vue
<script setup>
import { ref } from 'vue'
import { Panel, VueFlow, useVueFlow } from '@vue-flow/core'

const { updateNode } = useVueFlow()

const bgColor = ref('#eeeeee')

const label = ref('Node 1')

const nodes = ref([
  {
    id: '1',
    data: { label: label.value },
    style: { backgroundColor: bgColor.value },
    position: { x: 100, y: 100 },
  },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 200 } },
])

const edges = ref([{ id: 'e1-2', source: '1', target: '2' }])

function handleUpdate() {
  updateNode('1', { data: { label: label.value }, style: { backgroundColor: bgColor.value } })
}
</script>

<template>
  <VueFlow :nodes="nodes" :edges="edges" fit-view-on-init>
    <Panel position="top-right">
      <div class="field">
        <label for="label">Label:</label>
        <input id="label" v-model="label" @input="handleUpdate" />
      </div>

      <div class="field">
        <label for="bgColor">Background color:</label>
        <input id="bgColor" v-model="bgColor" type="color" @input="handleUpdate" />
      </div>
    </Panel>
  </VueFlow>
</template>


main.css
@import 'https://cdn.jsdelivr.net/npm/@vue-flow/core@1.46.3/dist/style.css';
@import 'https://cdn.jsdelivr.net/npm/@vue-flow/core@1.46.3/dist/theme-default.css';
@import 'https://cdn.jsdelivr.net/npm/@vue-flow/controls@latest/dist/style.css';
@import 'https://cdn.jsdelivr.net/npm/@vue-flow/minimap@latest/dist/style.css';
@import 'https://cdn.jsdelivr.net/npm/@vue-flow/node-resizer@latest/dist/style.css';

html,
body,
#app {
  margin: 0;
  height: 100%;
}

#app {
  text-transform: uppercase;
  font-family: 'JetBrains Mono', monospace;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
}

.vue-flow__minimap {
  transform: scale(75%);
  transform-origin: bottom right;
}

.vue-flow__panel {
    background-color:#2d3748;
    color:#fff;
    border-radius:8px;
    padding:8px;
    display:flex;
    flex-direction:column;
    gap:8px
}

.vue-flow__panel .field {
    display:flex;
    gap:8px;
    align-items:center
}

.vue-flow__panel label {
    display:blocK
}

.vue-flow__panel input {
    padding:2px;
    border-radius:5px
}