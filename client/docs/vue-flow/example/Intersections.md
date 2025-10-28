Node Intersections
Sometimes you need to know if two nodes intersect. useVueFlow provides you methods like getIntersectingNodes or isNodeIntersection to help you find out when two or more nodes intersect, or if a node intersects with a given area.

App.vue
<script setup>
import { computed, ref } from 'vue'
import { Panel, VueFlow, useVueFlow } from '@vue-flow/core'

/**
 * You can either use `getIntersectingNodes` to check if a given node intersects with others
 * or `isNodeIntersecting` to check if a node is intersecting with a given area
 */
const { onNodeDrag, getIntersectingNodes, isNodeIntersecting, updateNode, screenToFlowCoordinate } = useVueFlow()

const nodes = ref([
  {
    id: '1',
    data: { label: 'Node 1' },
    position: { x: 0, y: 0 },
  },
  {
    id: '2',
    data: { label: 'Node 2' },
    position: { x: 400, y: 400 },
  },
  {
    id: '3',
    data: { label: 'Node 3' },
    position: { x: 400, y: 0 },
  },
  {
    id: '4',
    data: { label: 'Node 4' },
    position: { x: 0, y: 400 },
  },
  {
    id: '5',
    style: { borderColor: 'red' },
    data: { label: 'Drag me  over another node' },
    position: { x: 200, y: 200 },
  },
])

const panelEl = ref()

const isIntersectingWithPanel = ref(false)

const panelPosition = computed(() => {
  if (!panelEl.value) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    }
  }

  const { left, top, width, height } = panelEl.value.$el.getBoundingClientRect()

  return {
    ...screenToFlowCoordinate({ x: left, y: top }),
    width,
    height,
  }
})

onNodeDrag(({ node: draggedNode }) => {
  const intersections = getIntersectingNodes(draggedNode)
  const intersectionIds = intersections.map((intersection) => intersection.id)

  isIntersectingWithPanel.value = isNodeIntersecting(draggedNode, panelPosition.value)

  for (const node of nodes.value) {
    const isIntersecting = intersectionIds.includes(node.id)

    updateNode(node.id, { class: isIntersecting ? 'intersecting' : '' })
  }
})
</script>

<template>
  <VueFlow :nodes="nodes" fit-view-on-init>
    <Panel ref="panelEl" position="bottom-right" :class="{ intersecting: isIntersectingWithPanel }"> </Panel>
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

.vue-flow__node.intersecting {
    background-color:#f15a16
}

.vue-flow__panel {
    height:250px;
    width:250px;
    border:1px dashed #ccc;
    pointer-events:none!important;
    border-radius:4px;
    display:flex;
    justify-content:center;
    align-items:center
}

.vue-flow__panel.intersecting {
    border-color:#f15a16;
    background-color:#f15a1608
}