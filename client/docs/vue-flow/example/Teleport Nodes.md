Teleport
Teleport your nodes to another dom element using Vue 3 Teleport.

App.vue
<script setup>
import { ref } from 'vue'
import { VueFlow } from '@vue-flow/core'
import Sidebar from './Sidebar.vue'
import TeleportableNode from './TeleportableNode.vue'

const nodes = ref([
  {
    id: '1',
    type: 'teleportable',
    position: { x: 125, y: 0 },
    data: { label: 'Click to teleport' },
  },
  {
    id: '2',
    type: 'teleportable',
    position: { x: 350, y: 200 },
    data: { label: 'Click to teleport' },
  },
  {
    id: '3',
    type: 'teleportable',
    position: { x: 0, y: 200 },
    data: { label: 'Click to teleport' },
  },
])

const edges = ref([
  {
    id: 'e1-2',
    source: '1',
    target: '2',
  },
])
</script>

<template>
  <div class="teleportflow">
    <VueFlow :nodes="nodes" :edges="edges" fit-view-on-init>
      <template #node-teleportable="{ id }">
        <TeleportableNode :id="id" />
      </template>
    </VueFlow>

    <Sidebar />
  </div>
</template>

Sidebar.vue
<template>
  <aside>
    <div class="description">Teleport destination</div>

    <div id="port" class="port"></div>
  </aside>
</template>

TeleportableNode.vue
<script setup>
import { Handle, Position } from '@vue-flow/core'
import { useTeleport } from './useTeleport.js'

const props = defineProps({
  id: {
    type: String,
    required: true,
  },
})

const { animation, transition, teleport, onClick } = useTeleport(props.id)

function changeAnimation() {
  animation.value = animation.value === 'fade' ? 'shrink' : 'fade'
}
</script>

<script>
export default {
  inheritAttrs: false,
}
</script>

<template>
  <teleport :disabled="!teleport" :to="teleport">
    <transition :name="animation">
      <div v-if="!transition" class="teleportable">
        <Handle type="target" :position="Position.Top" />

        [Node {{ id }}]

        <div class="buttons">
          <div v-if="teleport !== '#port'" class="button" @click.prevent="onClick('#port')">Teleport To Sidebar</div>

          <div v-if="teleport !== null" class="button" @click.prevent="onClick(null)">Teleport To Main Graph</div>

          <div class="button" @click.prevent="changeAnimation">Animation: {{ animation }}</div>
        </div>

        <Handle type="source" :position="Position.Bottom" />
      </div>
    </transition>
  </teleport>
</template>

useTeleport.js
import { getConnectedEdges, useVueFlow } from '@vue-flow/core'
import { nextTick, ref } from 'vue'

/**
 * Utility composable for specifying animations
 *
 * Animations that resize a node need to call the `updateNodeDimensions` function from store to update node handle positions
 * Otherwise edges do not connect properly
 */
export function useTeleport(id) {
  const animation = ref('fade')
  const transition = ref(false)
  const teleport = ref(null)

  const { updateNodeInternals, findNode, edges } = useVueFlow()

  /**
   * specify a selector to teleport to
   *
   * teleported elements still behave like they're at their position before,
   * i.e. if they emit events, they will still emit them up their regular tree
   */
  const fade = (destination, onFinish) => {
    setTimeout(() => {
      // teleport to destination or disable teleport
      teleport.value = destination

      setTimeout(() => {
        transition.value = false

        // if destination is null, defer hiding edges until node is teleported back
        if (!destination) {
          onFinish()
        }
      }, 500)
    }, 500)
  }

  const shrink = (destination, onFinish) => {
    setTimeout(() => {
      // teleport to destination or disable teleport
      teleport.value = destination

      setTimeout(() => {
        transition.value = false

        setTimeout(() => {
          // if destination is null, defer hiding edges until node is teleported back
          if (!destination) {
            updateNodeInternals([id])

            nextTick(() => {
              onFinish()
            })
          }
        }, 500)
      }, 500)
    }, 500)
  }

  /**
   * specify a selector to teleport to
   *
   * teleported elements still behave like they're at their position before,
   * i.e. if they emit events, they will still emit them up their regular tree
   */
  const onClick = (destination) => {
    const node = findNode(id)

    transition.value = true

    // save current teleport destination to data of node
    node.data.destination = destination

    // hide connected edges when teleporting
    const connectedEdges = getConnectedEdges([node], edges.value)

    // if destination is not null, hide edges immediately
    // check if nodes connected to edge are teleported and hide edge if one of them is
    if (destination) {
      connectedEdges.forEach(
        (edge) => (edge.hidden = !!findNode(edge.source).data.destination || !!findNode(edge.target).data.destination),
      )
    }

    const onFinish = () => {
      connectedEdges.forEach(
        (edge) => (edge.hidden = !!findNode(edge.source).data.destination || !!findNode(edge.target).data.destination),
      )
    }

    switch (animation.value) {
      case 'fade':
        fade(destination, onFinish)
        break
      case 'shrink':
        shrink(destination, onFinish)
    }
  }

  return {
    animation,
    transition,
    teleport,
    onClick,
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

.teleportflow {
    flex-direction:column;
    display:flex;
    height:100%
}

.teleportflow aside {
    display:flex;
    flex-direction:column;
    gap:5px;
    color:#fff;
    font-weight:700;
    border-right:1px solid #eee;
    padding:10px;
    font-size:12px;
    background:#10b981bf;
    -webkit-box-shadow:0px 5px 10px 0px rgba(0,0,0,.3);
    box-shadow:0 5px 10px #0000004d
}

.teleportflow aside .port>* {
    position:relative;
    margin-bottom:10px;
    cursor:grab;
    font-weight:500;
    -webkit-box-shadow:5px 5px 10px 2px rgba(0,0,0,.25);
    box-shadow:5px 5px 10px 2px #00000040
}

.teleportflow aside .description {
    margin-bottom:10px
}

.teleportflow .vue-flow-wrapper {
    flex-grow:1;
    height:100%
}

@media screen and (min-width: 640px) {
    .teleportflow {
    flex-direction:row
}

.teleportflow aside {
    min-width:25%
}


}

@media screen and (max-width: 639px) {
    .teleportflow aside .port {
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:5px
}


}

.teleportable {
    padding:10px;
    background:#fff;
    border:1px solid black;
    border-radius:10px;
    color:#000
}

.buttons {
    display:flex;
    flex-direction:column;
    justify-content:center;
    align-items:center;
    margin-top:5px;
    gap:5px
}

.buttons .button {
    background-color:#f5f5f5;
    cursor:pointer;
    padding:5px 10px;
    border:1px solid black;
    border-radius:10px;
    color:#000;
    font-weight:700;
    box-shadow:0 4px 6px -1px #0000001a,0 2px 4px -2px #0000001a
}

.buttons .button:hover {
    background:#000;
    color:#fff
}

.fade-enter-active,.fade-leave-active {
    transition:opacity .5s ease
}

.fade-enter-from,.fade-leave-to {
    opacity:0
}

.shrink-leave-active {
    animation:shrink .5s
}

.shrink-enter-active {
    animation:grow .5s
}

@keyframes grow {
    0% {
    transform:scale(.1)
}

to {
    transform:scale(1)
}


}

@keyframes shrink {
    0% {
    transform:scale(1)
}

to {
    transform:scale(.1)
}


}