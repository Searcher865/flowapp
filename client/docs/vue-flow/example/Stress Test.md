Stress
Vue Flow is built to be fast but there are limits.

Try out how many nodes you can get to render before your browser crashes.

App.vue
<script setup>
import { Panel, VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { MiniMap } from '@vue-flow/minimap'
import { nextTick, ref } from 'vue'
import { getElements } from './utils.js'

const { nodes: initialNodes, edges: initialEdges } = getElements(15, 15)

const nodes = ref(initialNodes)

const edges = ref(initialEdges)

const { dimensions, fitView } = useVueFlow()

function updatePos() {
  nodes.value = nodes.value.map((node) => {
    return {
      ...node,
      position: {
        x: Math.random() * dimensions.value.width,
        y: Math.random() * dimensions.value.height,
      },
    }
  })

  nextTick(() => {
    fitView({ padding: 0.5 })
  })
}
</script>

<template>
  <VueFlow :nodes="nodes" :edges="edges" :min-zoom="0.1" fit-view-on-init>
    <MiniMap />

    <Background />

    <Panel position="top-right">
      <button style="margin-right: 5px" @click="updatePos">update positions</button>
    </Panel>
  </VueFlow>
</template>

utils.js
export function getElements(xElements = 10, yElements = 10) {
  const initialNodes = []
  const initialEdges = []
  let nodeId = 1
  let recentNodeId = null

  for (let y = 0; y < yElements; y++) {
    for (let x = 0; x < xElements; x++) {
      const position = { x: x * 75, y: y * 75 }
      const node = {
        id: nodeId.toString(),
        style: { width: `50px`, fontSize: `11px`, zIndex: 1 },
        data: { label: `Node ${nodeId}` },
        class: 'light',
        position,
      }
      initialNodes.push(node)

      if (recentNodeId && nodeId <= xElements * yElements) {
        initialEdges.push({
          id: `${x}-${y}`,
          source: recentNodeId.toString(),
          target: nodeId.toString(),
          style: (edge) => {
            if (!edge.sourceNode.selected && !edge.targetNode.selected) {
              return
            }
            return { stroke: '#10b981', strokeWidth: 3 }
          },
        })
      }

      recentNodeId = nodeId
      nodeId++
    }
  }

  return {
    nodes: initialNodes,
    edges: initialEdges,
  }
}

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

.vue-flow__node.dark {
    background:#000;
    color:#fff
}
