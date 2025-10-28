Confirm Delete
Sometimes you want to confirm a delete action before it happens. Here's how you can do that with a simple dialog.

This example also demonstrates how to take-over the application of changes to the graph. This is useful when you want to confirm changes before they are applied.

App.vue
<script setup>
import { h, ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { useDialog } from './useDialog'
import Dialog from './Dialog.vue'

const { onConnect, addEdges, onNodesChange, onEdgesChange, applyNodeChanges, applyEdgeChanges } = useVueFlow()

const dialog = useDialog()

const nodes = ref([
  { id: '1', type: 'input', data: { label: 'Click me and' }, position: { x: 0, y: 0 } },
  { id: '2', data: { label: `press 'Backspace' to delete me` }, position: { x: 0, y: 100 } },
])

const edges = ref([{ id: 'e1-2', source: '1', target: '2' }])

function dialogMsg(id) {
  return h(
    'span',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
      },
    },
    [`Are you sure?`, h('br'), h('span', `[ELEMENT_ID: ${id}]`)],
  )
}

onConnect(addEdges)

onNodesChange(async (changes) => {
  const nextChanges = []

  for (const change of changes) {
    if (change.type === 'remove') {
      const isConfirmed = await dialog.confirm(dialogMsg(change.id))

      if (isConfirmed) {
        nextChanges.push(change)
      }
    } else {
      nextChanges.push(change)
    }
  }

  applyNodeChanges(nextChanges)
})

onEdgesChange(async (changes) => {
  const nextChanges = []

  for (const change of changes) {
    if (change.type === 'remove') {
      const isConfirmed = await dialog.confirm(dialogMsg(change.id))

      if (isConfirmed) {
        nextChanges.push(change)
      }
    } else {
      nextChanges.push(change)
    }
  }

  applyEdgeChanges(nextChanges)
})
</script>

<template>
  <VueFlow :nodes="nodes" :edges="edges" :apply-default="false" fit-view-on-init class="confirm-flow">
    <Background />

    <Dialog />
  </VueFlow>
</template>

## Direct Deletion without Confirmation

If you want to directly delete elements without a confirmation dialog, you can use the `onNodesChange` and `onEdgesChange` events provided by `useVueFlow` to detect when elements are marked for removal. These events are triggered when nodes or edges are deleted (e.g., by pressing the Backspace or Delete key).

Here's an example of how you might integrate this with your store:

```javascript
import { useVueFlow, onNodesChange, onEdgesChange } from '@vue-flow/core';
import { useFlowStore } from '../stores/flowStore'; // Assuming you have a Pinia store for your flow

const flowStore = useFlowStore();
const { onNodeDragStop } = useVueFlow(); // You might have other hooks here

onNodesChange((changes) => {
  const idsToRemove = changes.filter(change => change.type === 'remove').map(change => change.id);
  if (idsToRemove.length > 0) {
    flowStore.deleteElements(idsToRemove);
  }
});

onEdgesChange((changes) => {
  const idsToRemove = changes.filter(change => change.type === 'remove').map(change => change.id);
  if (idsToRemove.length > 0) {
    flowStore.deleteElements(idsToRemove);
  }
});
```


Dialog.vue
<script setup>
import { useDialogState } from './useDialog.js'

const { isVisible, message, resolve } = useDialogState()

function confirm() {
  resolve(true)
  isVisible.value = false
}

function cancel() {
  resolve(false)
  isVisible.value = false
}
</script>

<template>
  <div v-if="isVisible" class="dialog-overlay">
    <div class="dialog">
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24">
        <path
          fill="#e53e3e"
          d="M7 21q-.825 0-1.412-.587T5 19V6H4V4h5V3h6v1h5v2h-1v13q0 .825-.587 1.413T17 21zm2-4h2V8H9zm4 0h2V8h-2z"
        />
      </svg>

      <p v-if="typeof message === 'string'">{{ message }}</p>
      <component :is="message" v-else />

      <div class="actions">
        <button @click="confirm">Confirm</button>
        <button @click="cancel">Cancel</button>
      </div>
    </div>
  </div>
</template>

<style>
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
}

.dialog {
  background: #2d3748;
  padding: 20px;
  border-radius: 5px;
  text-align: center;
  color: white;
}

.dialog .actions {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  gap: 8px;
}

.dialog .actions button {
  background: #4a5568;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 5px;
  cursor: pointer;
}

.dialog .actions button:first-of-type:hover {
  background: #2563eb;
}

.dialog .actions button:last-of-type:hover {
  background: #e53e3e;
}
</style>

useDialog.js
import { ref } from 'vue'

/**
 * In a real world example you would want to avoid creating refs in a global scope like this
 */
const isVisible = ref(false)
const message = ref('')
let resolveCallback

export function useDialogState() {
  return {
    isVisible,
    message,
    resolve: (value) => {
      if (resolveCallback) {
        resolveCallback(value)
      }
    },
  }
}

export function useDialog() {
  return {
    confirm(msg) {
      isVisible.value = true
      message.value = msg
      return new Promise((resolve) => {
        resolveCallback = resolve
      })
    },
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

