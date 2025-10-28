Connection Validation
To validate connections before they are created you can either pass a function to the is-valid-connection prop of the <Handle /> component or use the onConnect event of the <VueFlow /> component.

Another alternative is to pass a isValidConnection function to the is-valid-connection prop of the <VueFlow /> component. This function will be applied to all connections in the flow (even existing ones).

Using a handle in a custom node

<script setup>
import { Handle, Position } from '@vue-flow/core'
</script>

<template>
  <Handle type="source" :position="Position.Right" />
  <Handle type="target" :position="Position.Left" />
</template>

App.vue
<script setup>
import { ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import CustomInput from './CustomInput.vue'
import CustomNode from './CustomNode.vue'

const { addEdges } = useVueFlow()

const nodes = ref([
  {
    id: '0',
    type: 'input',
    position: { x: 0, y: 150 },
    // only target `B` is valid for this node
    data: { validTarget: 'B', validSource: '0' },
  },
  {
    id: 'A',
    type: 'custom',
    position: { x: 250, y: 0 },
    // no valid connections can be made for this node
    data: {},
  },
  {
    id: 'B',
    type: 'custom',
    position: { x: 250, y: 150 },
    // only source `0` is valid for this node
    data: { validTarget: 'B', validSource: '0' },
  },
  {
    id: 'C',
    type: 'custom',
    position: { x: 250, y: 300 },
    // no valid connections can be made for this node
    data: {},
  },
])

const edges = ref([])

function onConnectStart({ nodeId, handleType }) {
  //console.log('on connect start', { nodeId, handleType })
}

function onConnectEnd(event) {
  //console.log('on connect end', event)
}

function onConnect(params) {
  //console.log('on connect', params)
  addEdges(params)
}
</script>

<template>
  <VueFlow
    :nodes="nodes"
    :edges="edges"
    fit-view-on-init
    class="validationflow"
    @connect="onConnect"
    @connect-start="onConnectStart"
    @connect-end="onConnectEnd"
  >
    <template #node-input="props">
      <CustomInput :data="props.data" />
    </template>

    <template #node-custom="props">
      <CustomNode :id="props.id" :data="props.data" />
    </template>
  </VueFlow>
</template>


CustomInput.vue
<script setup>
import { Handle, Position } from '@vue-flow/core'

const props = defineProps({
  data: {
    type: Object,
    required: true,
  },
})

function isValidConnection(connection) {
  return connection.target === props.data.validTarget && connection.source === props.data.validSource
}
</script>

<script>
export default {
  inheritAttrs: false,
}
</script>

<template>
  <div>Only connectable with {{ data.validTarget }}</div>
  <Handle type="source" :position="Position.Right" :is-valid-connection="isValidConnection" />
</template>

CustomNode.vue
<script setup>
import { Handle, Position } from '@vue-flow/core'

const props = defineProps({
  id: {
    type: String,
    required: true,
  },
  data: {
    type: Object,
    required: true,
  },
})

function isValidConnection(connection) {
  return connection.target === props.data.validTarget && connection.source === props.data.validSource
}
</script>

<script>
export default {
  inheritAttrs: false,
}
</script>

<template>
  <Handle type="target" :position="Position.Left" :is-valid-connection="isValidConnection" />
  <div>{{ props.id }}</div>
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

.validationflow .vue-flow__node {
    width:150px;
    border-radius:5px;
    padding:10px;
    color:#555;
    border:1px solid #ddd;
    text-align:center;
    font-size:12px
}

.validationflow .vue-flow__node-customnode {
    background:#e6e6e9;
    border:1px solid #ddd
}

.validationflow .vue-flow__node-custominput .vue-flow__handle {
    background:#e6e6e9
}

.validationflow .vue-flow__node-custominput {
    background:#fff
}

.validationflow .vue-flow__handle-connecting {
    background:#ff6060
}

.validationflow .vue-flow__handle-valid {
    background:#5d9
}