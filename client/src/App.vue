<template>
  <div id="app-container">
    <TheHeader />
    <div class="content-wrapper">
      <Sidebar v-if="uiStore.isSidebarOpen" />
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <!-- Modals -->
    <ManagementModal
      v-if="activeModalConfig"
      :title="activeModalConfig.title"
      :columns="activeModalConfig.columns"
    />

    <ScriptInstanceModal
      v-if="showScriptInstanceModal"
      :instance="currentScriptInstance"
      :item-type="currentScriptType"
      @close="showScriptInstanceModal = false"
      @save="handleSaveScriptInstance"
      @delete="handleDeleteScriptInstance"
    />

    <EditRequestNodeModal
      v-if="showEditRequestNodeModal"
      :instance="requestNodeToEdit"
      @close="handleCloseRequestNodeModal"
      @save="handleSaveRequestNode"
      @delete="handleDeleteRequestNode"
    />

    <EditRequestNameModal
      v-if="showEditRequestNameModal"
      :instance="requestNameToEdit"
      :instance-type="requestNameType"
      @close="handleCloseRequestNameModal"
      @save="handleSaveRequestName"
      @delete="handleDeleteRequestName"
    />

    <HeadersInstanceModal
      v-if="showHeadersInstanceModal"
      :instance="headersInstanceToEdit"
      @close="showHeadersInstanceModal = false"
      @save="handleSaveHeadersInstance"
      @delete="handleDeleteHeadersInstance"
    />

    <BodyInstanceModal
      v-if="showBodyInstanceModal"
      :instance="bodyInstanceToEdit"
      @close="showBodyInstanceModal = false"
      @save="handleSaveBodyInstance"
      @delete="handleDeleteBodyInstance"
    />

    <TestCasesModal v-if="uiStore.isTestCasesModalOpen" />
    <RelatedTestCasesModal v-if="uiStore.isRelatedTestCasesModalOpen" />
    <RelatedTestCasesByEdgeModal v-if="uiStore.isRelatedTestCasesByEdgeModalOpen" />
    <EnvironmentsModal v-if="uiStore.isEnvironmentsModalOpen" @close="uiStore.closeAllModals" />
    <EditTestCaseModal v-if="uiStore.isEditTestCaseModalOpen" />
    <ChangePasswordModal v-if="uiStore.isChangePasswordModalOpen" />
  </div>
</template>

<script setup>
import TheHeader from './components/layout/TheHeader.vue';
import Sidebar from './components/layout/Sidebar.vue';
import ManagementModal from './components/modals/ManagementModal.vue';
import ScriptInstanceModal from './components/modals/ScriptInstanceModal.vue';
import EditRequestNodeModal from './components/modals/EditRequestNodeModal.vue';
import EditRequestNameModal from './components/modals/EditRequestNameModal.vue';
import HeadersInstanceModal from './components/modals/HeadersInstanceModal.vue';
import BodyInstanceModal from './components/modals/BodyInstanceModal.vue';
import TestCasesModal from './components/modals/TestCasesModal.vue';
import RelatedTestCasesModal from './components/modals/RelatedTestCasesModal.vue';
import RelatedTestCasesByEdgeModal from './components/modals/RelatedTestCasesByEdgeModal.vue';
import EnvironmentsModal from './components/modals/EnvironmentsModal.vue';
import EditTestCaseModal from './components/modals/EditTestCaseModal.vue';
import ChangePasswordModal from './components/modals/ChangePasswordModal.vue';
import { useUiStore } from './stores/uiStore';
import { useModalManager } from './composables/useModalManager';
import { computed, toRefs, watch } from 'vue'; // Import toRefs and watch
import { useDataStore } from './stores/dataStore'; // Import useDataStore

const uiStore = useUiStore();
const dataStore = useDataStore(); // Initialize dataStore
const modalManager = useModalManager(); // Keep the original modalManager for direct function calls

const { 
  showScriptInstanceModal,
  currentScriptInstance,
  currentScriptType,
  showEditRequestNameModal,
  requestNameToEdit,
  requestNameType,
  showEditRequestNodeModal,
  requestNodeToEdit,
  showHeadersInstanceModal,
  headersInstanceToEdit,
  showBodyInstanceModal,
  bodyInstanceToEdit,
  handleSaveScriptInstance,
  handleDeleteScriptInstance,
  handleSaveRequestName,
  handleDeleteRequestName,
  handleSaveRequestNode,
  handleCloseRequestNodeModal,
  handleDeleteRequestNode,
  handleCloseRequestNameModal,
  handleSaveHeadersInstance,
  handleDeleteHeadersInstance,
  handleSaveBodyInstance,
  handleDeleteBodyInstance,
} = toRefs(modalManager);
const scriptsModalConfig = {
  title: 'Scripts Management',
  columns: [
    {
      title: 'Pre-scripts',
      type: 'pre-script',
      createAction: () => modalManager.openScriptInstanceModal('pre-script'),
      editAction: (instance) => modalManager.openScriptInstanceModal('pre-script', instance),
      showAddToCanvas: true,
    },
    {
      title: 'Post-Scripts',
      type: 'post-script',
      createAction: () => modalManager.openScriptInstanceModal('post-script'),
      editAction: (instance) => modalManager.openScriptInstanceModal('post-script', instance),
      showAddToCanvas: true,
    },
    {
      title: 'Code Blocks',
      type: 'code-block',
      createAction: () => modalManager.openScriptInstanceModal('code-block'),
      editAction: (instance) => modalManager.openScriptInstanceModal('code-block', instance),
      showAddToCanvas: false,
    },
  ],
};

const dataModalConfig = {
  title: 'Data Management',
  columns: [
    {
      title: 'Request name',
      type: 'request-name',
      createAction: () => modalManager.openEditRequestNameModal(null),
      editAction: (instance) => modalManager.openEditRequestNameModal(instance),
      showAddToCanvas: true,
    },
    {
      title: 'Headers',
      type: 'headers',
      createAction: () => modalManager.openHeadersInstanceModal(null),
      editAction: (instance) => modalManager.openHeadersInstanceModal(instance),
      showAddToCanvas: true,
    },
    {
      title: 'Body',
      type: 'body',
      createAction: () => modalManager.openBodyInstanceModal(null),
      editAction: (instance) => modalManager.openBodyInstanceModal(instance),
      showAddToCanvas: true,
    },
  ],
};

const structureModalConfig = {
  title: 'Структура',
  columns: [
    {
      title: 'Request',
      type: 'request',
      createAction: () => modalManager.openEditRequestNodeModal(null),
      editAction: (instance) => modalManager.openEditRequestNodeModal(instance),
      showAddToCanvas: true,
    },
    {
      title: 'Folder',
      type: 'folder',
      createAction: () => modalManager.openEditRequestNameModal(null, 'folder'),
      editAction: (instance) => modalManager.openEditRequestNameModal(instance),
      showAddToCanvas: true,
    },
  ],
};

const activeModalConfig = computed(() => {
  switch (uiStore.activeManagementModal) {
    case 'scripts':
      return scriptsModalConfig;
    case 'data':
      return dataModalConfig;
    case 'structure':
      return structureModalConfig;
    default:
      return null;
  }
});

watch(activeModalConfig, (newConfig) => {
  if (newConfig) {
    const typesToFetch = newConfig.columns.map(column => column.type);
    dataStore.fetchInstancesByType(typesToFetch);
  }
}, { immediate: true }); // immediate: true to run on initial load if modal is active
</script>

<style>
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  overflow: hidden; /* Prevent body scrolling */
}

#app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.content-wrapper {
  display: flex;
  flex-grow: 1;
  height: calc(100vh - 60px); /* Explicitly set height based on header */
  overflow: hidden;
}

.main-content {
  flex-grow: 1;
  position: relative;
  height: 100%;
}
</style>