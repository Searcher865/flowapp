
<template>
  <div class="flow-builder-container" @drop="onDrop">
    <div v-show="isLoading" class="loading-indicator">
      <div class="spinner"></div>
    </div>
    
    <VueFlow 
      v-model="elements" 
      :only-render-visible-elements="false"
      elevate-edges-on-select
      elevate-nodes-on-select
      :min-zoom="uiStore.isZoomLocked ? 0.5 : 0.1"
      :max-zoom="10"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
    >
      <MiniMap />
      <Controls />

      <NodeToolbar :is-visible="!!selectedNode" :node-id="selectedNode?.id" :position="Position.Top">
        <button @click="modalManager.openEditInstanceModalFromNode(selectedNode)">Edit</button>
        <button @click="handleOpenRelatedTestCasesModal()">tc</button>
        <button @click="modalManager.openEditNodeGeometryModal(selectedNode)">X:Y</button>
        <button v-if="uiStore.isBuildingTestCase" @click="handleAddNodeClick($event)">+</button>
        <button
          v-if="uiStore.isBuildingTestCase && sequenceNumbersForSelectedNode.length > 0"
          @click="handleRemoveClick($event)"
        >
          -
        </button>
        <button
          v-if="uiStore.isBuildingTestCase && sequenceNumbersForSelectedNode.length > 0"
          @click="handleEditClick($event)"
        >
          Edit #
        </button>
      </NodeToolbar>

      <!-- Add a background dropzone indicator -->
      <div 
        class="dropzone" 
        :class="{ 'drag-over': isDragOver }"
      >
        <div v-if="isDragOver" class="dropzone-text">Drop here</div>
      </div>

      <!-- Слоты для кастомных узлов -->
      <template #node-folder="props">
        <FolderNode :data="props.data" />
      </template>
      <template #node-request="props">
        <RequestNode :data="props.data" />
      </template>
      
      <!-- Один слот для всех простых узлов -->
      <template #node-simple="props">
        <SimpleNode :data="props.data" />
      </template>

      <!-- Слоты для вложенных узлов Request -->
      <template #node-request-name="props">
        <SimpleNode :data="props.data" />
      </template>
      <template #node-headers="props">
        <SimpleNode :data="props.data" />
      </template>
      <template #node-body="props">
        <SimpleNode :data="props.data" />
      </template>
      <template #node-pre-script="props">
        <SimpleNode :data="props.data" />
      </template>
      <template #node-post-script="props">
        <SimpleNode :data="props.data" />
      </template>

    </VueFlow>

    <ScriptInstanceModal
      v-if="modalManager.showScriptInstanceModal.value"
      :item-type="modalManager.currentScriptType.value"
      :instance="modalManager.currentScriptInstance.value"
      @close="modalManager.showScriptInstanceModal.value = false"
      @save="modalManager.handleSaveScriptInstance"
      @delete="modalManager.handleDeleteScriptInstance"
    />

    <EditRequestNameModal
      v-if="modalManager.showEditRequestNameModal.value"
      :instance="modalManager.requestNameToEdit.value"
      @close="modalManager.showEditRequestNameModal.value = false"
      @save="modalManager.handleSaveRequestName"
      @delete="modalManager.handleDeleteRequestName"
    />

    <HeadersInstanceModal
      v-if="modalManager.showHeadersInstanceModal.value"
      :instance="modalManager.headersInstanceToEdit.value"
      @close="modalManager.showHeadersInstanceModal.value = false"
      @save="modalManager.handleSaveHeadersInstance"
      @delete="modalManager.handleDeleteHeadersInstance"
    />

    <BodyInstanceModal
      v-if="modalManager.showBodyInstanceModal.value"
      :instance="modalManager.bodyInstanceToEdit.value"
      @close="modalManager.showBodyInstanceModal.value = false"
      @save="modalManager.handleSaveBodyInstance"
      @delete="modalManager.handleDeleteBodyInstance"
    />

    <TestCasesModal
      v-if="uiStore.isTestCasesModalOpen"
      @close="uiStore.closeAllModals"
    />

    <EditRequestNodeModal
      v-if="modalManager.showEditRequestNodeModal.value"
      :instance="modalManager.requestNodeToEdit.value"
      @save="modalManager.handleSaveRequestNode"
      @close="modalManager.handleCloseRequestNodeModal"
    />

    <EditSequenceNumberModal
      v-if="isEditModalVisible"
      :current-number="numberToEdit?.number"
      @save="handleSaveEditedNumber"
      @close="handleCloseEditModal"
    />

    <div v-if="dropdown.visible" class="sequence-dropdown" :style="{ top: dropdown.top, left: dropdown.left }">
      <div v-if="dropdown.action === 'selectParent'" class="dropdown-title">Выбрать родителя:</div>
      <button v-for="item in dropdown.items" :key="item.id" @click="executeDropdownAction(item)">
        <span v-if="dropdown.action === 'remove'">Удалить {{ item.display }}</span>
        <span v-if="dropdown.action === 'edit'">Редактировать {{ item.display }}</span>
        <span v-if="dropdown.action === 'selectParent'">Родитель {{ item.display }}</span>
      </button>
    </div>

    <TestCaseErrorModal
      v-if="uiStore.testCaseError"
      :message="uiStore.testCaseError"
    />

    <EnvironmentsModal
      v-if="uiStore.isEnvironmentsModalOpen"
      @close="uiStore.isEnvironmentsModalOpen = false"
    />

    <RunCollectionModal
      v-if="uiStore.isRunnerModalOpen"
      :z-index="1001"
    />

    <RunSingleRequestModal
      v-if="uiStore.isSingleRunModalOpen"
    />

    <EditNodeGeometryModal
      v-if="modalManager.showEditNodeGeometryModal.value"
      :node="modalManager.nodeToEditGeometry.value"
      @close="modalManager.handleCloseNodeGeometryModal"
      @save="modalManager.handleSaveNodeGeometry"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch, nextTick } from 'vue';
import { storeToRefs } from 'pinia';
import { VueFlow, useVueFlow, Position } from '@vue-flow/core';
import { NodeToolbar } from '@vue-flow/node-toolbar';
import { useElementsStore } from '../stores/elementsStore';
import { useFlowOrchestratorStore } from '../stores/flowOrchestratorStore';
import { useUiStore } from '../stores/uiStore';
import { useDataStore } from '../stores/dataStore';
import flowSyncService from '../services/flowSyncService';
import useDragAndDrop from '../composables/useDragAndDrop';
import { useModalManager } from '../composables/useModalManager';
import { useFlowEvents } from '../composables/useFlowEvents';
import { useLazyLoading } from '../composables/useLazyLoading';
import { useVueFlowInstance } from '../composables/useVueFlowInstance';
import { useFlowHighlighter } from '../composables/useFlowHighlighter';

import { MiniMap } from '@vue-flow/minimap';
import { Controls } from '@vue-flow/controls';
import ScriptInstanceModal from '../components/modals/ScriptInstanceModal.vue';
import EditRequestNameModal from '../components/modals/EditRequestNameModal.vue';
import HeadersInstanceModal from '../components/modals/HeadersInstanceModal.vue';
import BodyInstanceModal from '../components/modals/BodyInstanceModal.vue';
import TestCasesModal from '../components/modals/TestCasesModal.vue';
import EditSequenceNumberModal from '../components/modals/EditSequenceNumberModal.vue';
import TestCaseErrorModal from '../components/modals/TestCaseErrorModal.vue';
import EditRequestNodeModal from '../components/modals/EditRequestNodeModal.vue';
import EnvironmentsModal from '../components/modals/EnvironmentsModal.vue'; // New import
import RunCollectionModal from '../components/modals/RunCollectionModal.vue'; // New import
import RunSingleRequestModal from '../components/modals/RunSingleRequestModal.vue'; // New import
import EditNodeGeometryModal from '../components/modals/EditNodeGeometryModal.vue';

import '@vue-flow/minimap/dist/style.css';
import '@vue-flow/controls/dist/style.css';

import FolderNode from '../components/nodes/FolderNode.vue';
import RequestNode from '../components/nodes/RequestNode.vue';
import SimpleNode from '../components/nodes/SimpleNode.vue';

// --- Stores ---
const elementsStore = useElementsStore();
const orchestratorStore = useFlowOrchestratorStore();
const uiStore = useUiStore();
const dataStore = useDataStore();

// --- Refs and State ---
const { elements, flowId } = storeToRefs(elementsStore);
const { isLoading } = storeToRefs(orchestratorStore);
const { getSelectedNodes, updateNodeInternals, setNodes, onInit, fitView, viewport } = useVueFlow();

watch(() => viewport.value.zoom, (zoom) => {
  uiStore.setCurrentZoom(zoom);
});
const isEditModalVisible = ref(false);
const numberToEdit = ref(null); // Will hold the { id, display, number } object

// --- Composables ---
const { isDragOver, onDragOver, onDragLeave, onDrop } = useDragAndDrop();
const modalManager = useModalManager();
const { setInstance } = useVueFlowInstance();
onInit((instance) => setInstance(instance));
useFlowEvents(elements);
const { loadVisibleElements } = useLazyLoading();
const { highlightTestCaseEdges, unhighlightEdges } = useFlowHighlighter(flowId);

watch([() => uiStore.isGoToModeActive, () => uiStore.currentGoToIndex], async ([isActive, newIndex]) => {
  if (isActive && uiStore.goToElements.length > 0) {
    await nextTick();
    const element = uiStore.goToElements[newIndex];
    if (element) {
      const ancestors = await dataStore.getAncestors(element.id);
      const elementsToAdd = [element, ...ancestors].filter(el => !elementsStore.getElementById(el.id));

      if (elementsToAdd.length > 0) {
        elementsStore.addElements(elementsToAdd);
        await nextTick();
      }

      fitView({
        nodes: [element.id],
        padding: 0.2,
        maxZoom: 2,
      });
    }
  }
});

// Watch for changes in the selected test case and trigger highlighting
watch(() => uiStore.selectedTestCaseId, (newId, oldId) => {
  if (newId) {
    highlightTestCaseEdges(newId);
  } else {
    unhighlightEdges();
  }
});

// --- Toolbar State ---
const selectedNode = computed(() => getSelectedNodes.value[0]);
const sequenceNumbersForSelectedNode = computed(() => {
  if (!selectedNode.value) return [];
  return uiStore.testCaseSequenceNumbers[selectedNode.value.id] || [];
});

const dropdown = ref({
  visible: false,
  items: [],
  top: '0px',
  left: '0px',
  action: null, // 'remove', 'edit', or 'selectParent'
});

const openActionDropdown = (action, event, items) => {
  const rect = event.target.getBoundingClientRect();
  dropdown.value = {
    visible: true,
    items: items,
    top: `${rect.bottom}px`,
    left: `${rect.left}px`,
    action: action,
  };
};

const handleAddNodeClick = (event) => {
  if (!selectedNode.value) return;
  const nodeInfo = elementsStore.elements.find(el => el.id === selectedNode.value.id);
  if (!nodeInfo || !nodeInfo.parentNode) {
    uiStore.addNodeToCurrentTestCase(selectedNode.value.id);
    return;
  }
  const parentSequenceNumbers = uiStore.testCaseSequenceNumbers[nodeInfo.parentNode] || [];
  if (parentSequenceNumbers.length > 1) {
    openActionDropdown('selectParent', event, parentSequenceNumbers);
  } else {
    uiStore.addNodeToCurrentTestCase(selectedNode.value.id);
  }
};

const handleRemoveClick = (event) => {
  const numbers = sequenceNumbersForSelectedNode.value;
  if (numbers.length === 1) {
    uiStore.removeElementById(numbers[0].id);
  } else if (numbers.length > 1) {
    openActionDropdown('remove', event, numbers);
  }
};

const executeDropdownAction = (item) => {
  if (dropdown.value.action === 'remove') {
    uiStore.removeElementById(item.id);
  } else if (dropdown.value.action === 'edit') {
    numberToEdit.value = item;
    isEditModalVisible.value = true;
  } else if (dropdown.value.action === 'selectParent') {
    uiStore.addNodeToCurrentTestCase(selectedNode.value.id, item.number);
  }
  dropdown.value.visible = false;
};

const handleEditClick = (event) => {
  const numbers = sequenceNumbersForSelectedNode.value;
  if (numbers.length === 1) {
    numberToEdit.value = numbers[0];
    isEditModalVisible.value = true;
  } else if (numbers.length > 1) {
    openActionDropdown('edit', event, numbers);
  }
};

const handleSaveEditedNumber = (payload) => {
  uiStore.editElementById({ elementId: numberToEdit.value.id, newNumber: payload.newNumber });
  isEditModalVisible.value = false;
};

const handleCloseEditModal = () => {
  isEditModalVisible.value = false;
  numberToEdit.value = null;
};

const handleOpenRelatedTestCasesModal = () => {
  if (!selectedNode.value) return;
  uiStore.openRelatedTestCasesModal(selectedNode.value.id);
};

// --- Lifecycle ---
onMounted(async () => {
  await orchestratorStore.initializeFlow();
  if (flowId.value) {
    flowSyncService.initialize(flowId.value);
  }
  setTimeout(() => {
    loadVisibleElements();
  }, 1000);
});

</script>

<style scoped>
/* ... existing styles ... */
.flow-builder-container {
  height: 100%;
  width: 100%;
  position: relative;
}

.dropzone {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: transparent;
  transition: background-color 0.2s ease;
  z-index: 1; /* Below nodes but above background */
  pointer-events: none; /* Allow clicks to go through */
  display: flex;
  justify-content: center;
  align-items: center;
}

.dropzone.drag-over {
  background-color: rgba(0, 150, 255, 0.1);
  border: 2px dashed #09f;
}

.dropzone-text {
  font-size: 1.5em;
  color: #09f;
  font-weight: bold;
}


.loading-indicator {
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 10;
  pointer-events: none;
}

.spinner {
  border: 2px solid rgba(0, 0, 0, 0.1);
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border-left-color: #09f;
  animation: spin 1s ease infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>

<style>
/* Global styles for toolbar */
.vue-flow__node-toolbar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  background-color: #2d3748;
  padding: 4px 8px;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
}

.vue-flow__node-toolbar button {
  background: #4a5568;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.vue-flow__node-toolbar button:hover {
  background: #2563eb;
}

.sequence-dropdown {
  position: absolute;
  background-color: #2d3748;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  z-index: 100;
  display: flex;
  flex-direction: column;
}

.dropdown-title {
  color: #a0aec0;
  padding: 8px 12px;
  font-size: 0.8rem;
  font-weight: bold;
}

.sequence-dropdown button {
  background: #4a5568;
  color: white;
  border: none;
  padding: 8px 12px;
  cursor: pointer;
  text-align: left;
}

.sequence-dropdown button:hover {
  background: #2563eb;
}
</style>
