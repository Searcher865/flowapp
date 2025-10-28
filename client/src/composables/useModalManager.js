import { ref, computed, nextTick } from 'vue';
import { useVueFlow } from '@vue-flow/core';
import { useDataStore } from '../stores/dataStore';
import { useInteractionStore } from '../stores/interactionStore';
import { useElementsStore } from '../stores/elementsStore';

export function useModalManager() {
  const dataStore = useDataStore();
  const interactionStore = useInteractionStore();
  const elementsStore = useElementsStore();

  // State for ScriptInstanceModal
  const showScriptInstanceModal = ref(false);
  const currentScriptInstance = ref(null);
  const currentScriptType = ref(null);

  // State for EditRequestNameModal (for folders)
  const showEditRequestNameModal = ref(false);
  const requestNameToEdit = ref(null);
  const requestNameType = ref(null);

  // State for EditRequestNodeModal (for requests)
  const showEditRequestNodeModal = ref(false);
  const requestNodeToEdit = ref(null);

  // State for HeadersInstanceModal
  const showHeadersInstanceModal = ref(false);
  const headersInstanceToEdit = ref(null);

  // State for BodyInstanceModal
  const showBodyInstanceModal = ref(false);
  const bodyInstanceToEdit = ref(null);

  // State for EditNodeGeometryModal
  const showEditNodeGeometryModal = ref(false);
  const nodeToEditGeometry = ref(null);

  // --- Generic open functions for modals ---
  async function openScriptInstanceModal(type, instance = null) {
    currentScriptType.value = type;
    currentScriptInstance.value = instance;
    showScriptInstanceModal.value = true;
  }

  async function openEditRequestNameModal(instance = null, type = 'request-name') {
    requestNameToEdit.value = instance;
    requestNameType.value = type;
    showEditRequestNameModal.value = true;
  }

  async function openHeadersInstanceModal(instance = null) {
    headersInstanceToEdit.value = instance;
    showHeadersInstanceModal.value = true;
  }

  async function openBodyInstanceModal(instance = null) {
    bodyInstanceToEdit.value = instance;
    showBodyInstanceModal.value = true;
  }

  async function openEditRequestNodeModal(instance = null) {
    requestNodeToEdit.value = instance;
    showEditRequestNodeModal.value = true;
  }

  async function openEditNodeGeometryModal(node) {
    nodeToEditGeometry.value = node;
    showEditNodeGeometryModal.value = true;
  }

  // --- Function to open modal from selected node (used by FlowBuilder) ---
  async function openEditInstanceModalFromNode(element) {
    if (!element) return;

    // For request and folder nodes, we need to fetch the actual instance data
    if (element.type === 'request' || element.type === 'folder') {
      if (!element.instanceId) {
        console.warn(`[useModalManager] Request/Folder element ${element.id} has no instanceId. Cannot open edit modal.`);
        return;
      }
      const instance = await dataStore.getInstance(element.instanceId);
      if (!instance) {
        console.error(`[useModalManager] Instance with ID ${element.instanceId} not found for element ${element.id}.`);
        return;
      }

      if (element.type === 'request') {
        requestNodeToEdit.value = instance; // Pass the fetched instance
        showEditRequestNodeModal.value = true;
      } else { // element.type === 'folder'
        requestNameToEdit.value = instance; // Pass the fetched instance
        showEditRequestNameModal.value = true;
      }
      return;
    }

    if (!element.instanceId) {
      //console.log('Element has no instanceId. Aborting.', element?.data);
      return;
    }

    const instanceId = element.instanceId;
    const instanceType = element.type;

    //console.log(`[useModalManager] Searching for instance with ID: ${instanceId} and type: ${instanceType}`);
    
    const instance = await dataStore.getInstance(instanceId);

    if (instance) {
      if (['pre-script', 'post-script', 'code-block'].includes(instanceType)) {
        openScriptInstanceModal(instanceType, instance);
      } else if (instanceType === 'request-name') {
        openEditRequestNameModal(instance);
      } else if (instanceType === 'headers') {
        openHeadersInstanceModal(instance);
      } else if (instanceType === 'body') {
        openBodyInstanceModal(instance);
      } else {
        console.error(`[useModalManager] Instance with id ${instanceId} not found in dataStore or type not handled.`);
      }
    }
  }

  // --- Handlers for ScriptInstanceModal ---
  const handleSaveScriptInstance = async (data) => {
    if (currentScriptInstance.value) {
      await dataStore.updateInstance(currentScriptInstance.value.id, data);
    } else {
      await dataStore.createInstance(data.type, data.name, data.data);
    }
    showScriptInstanceModal.value = false;
    currentScriptInstance.value = null;
    currentScriptType.value = null;
  };

  const handleDeleteScriptInstance = async (id) => {
    await dataStore.deleteInstance(id);
    showScriptInstanceModal.value = false;

    currentScriptInstance.value = null;
    currentScriptType.value = null;
  };

  // --- Handlers for EditRequestNameModal (for folders) ---
  const handleSaveRequestName = async ({ id, name }) => {
    if (requestNameToEdit.value?._isElement) {
      await interactionStore.updateNodeData(id, { label: name });
    } else if (requestNameToEdit.value) {
      await dataStore.updateInstance(id, { name });
    } else {
      await dataStore.createInstance(requestNameType.value, name);
    }
    showEditRequestNameModal.value = false;

    requestNameToEdit.value = null;
    requestNameType.value = null;
  };

  const handleDeleteRequestName = async (id) => {
    await dataStore.deleteInstance(id);
    showEditRequestNameModal.value = false;

    requestNameToEdit.value = null;
  };

  // --- Handlers for EditRequestNodeModal ---
  const handleSaveRequestNode = async ({ id, data }) => {
    let updatedId = id;
    if (id) {
      // Update existing instance
      await dataStore.updateInstance(id, { name: data.name, data: { method: data.method, urlPapi: data.urlPapi, urlSpaApi: data.urlSpaApi } });
    } else {
      // Create new instance
      const newInstance = await dataStore.createInstance('request', data.name, { method: data.method, urlPapi: data.urlPapi, urlSpaApi: data.urlSpaApi });
      updatedId = newInstance.id;
    }
    showEditRequestNodeModal.value = false;
    await dataStore.fetchInstancesByType(['request']);
    requestNodeToEdit.value = null;

    const { updateNodeInternals, setNodes } = useVueFlow();
    updateNodeInternals([updatedId]);
    await nextTick();
    setNodes(elementsStore.elements);

    return updatedId; // Return the ID of the updated/created instance
  };

  const handleCloseRequestNodeModal = () => {
    showEditRequestNodeModal.value = false;
    requestNodeToEdit.value = null;
  };

  const handleCloseRequestNameModal = () => {
    showEditRequestNameModal.value = false;
    requestNameToEdit.value = null;
  };

  const handleDeleteRequestNode = async (id) => {
    await dataStore.deleteInstance(id);
    showEditRequestNodeModal.value = false;
    await dataStore.fetchInstancesByType(['request']);
    requestNodeToEdit.value = null;
  };

  // --- Handlers for HeadersInstanceModal ---
  const handleSaveHeadersInstance = async (data) => {
    if (headersInstanceToEdit.value) {
      await dataStore.updateInstance(headersInstanceToEdit.value.id, data);
    } else {
      await dataStore.createInstance(data.type, data.name, data.data);
    }
    showHeadersInstanceModal.value = false;
    await dataStore.fetchInstancesByType(['headers']);
    headersInstanceToEdit.value = null;
  };

  const handleDeleteHeadersInstance = async (id) => {
    await dataStore.deleteInstance(id);
    showHeadersInstanceModal.value = false;
    await dataStore.fetchInstancesByType(['headers']);
    headersInstanceToEdit.value = null;
  };

  // --- Handlers for BodyInstanceModal ---
  const handleSaveBodyInstance = async (data) => {
    if (bodyInstanceToEdit.value) {
      await dataStore.updateInstance(bodyInstanceToEdit.value.id, data);
    } else {
      await dataStore.createInstance(data.type, data.name, data.data);
    }
    showBodyInstanceModal.value = false;
    await dataStore.fetchInstancesByType(['body']);
    bodyInstanceToEdit.value = null;
  };

  const handleDeleteBodyInstance = async (id) => {
    await dataStore.deleteInstance(id);
    showBodyInstanceModal.value = false;
    await dataStore.fetchInstancesByType(['body']);
    bodyInstanceToEdit.value = null;
  };

  // --- Handlers for EditNodeGeometryModal ---
  const handleSaveNodeGeometry = ({ nodeId, position, dimensions }) => {
    const positionChange = { id: nodeId, type: 'position', position };
    const dimensionsChange = { id: nodeId, type: 'dimensions', dimensions };
    elementsStore.applyChanges([positionChange, dimensionsChange], true);
    interactionStore.moveNode({ id: nodeId, position });
    interactionStore.updateNodeDimensions({ id: nodeId, dimensions });
    showEditNodeGeometryModal.value = false;
  };

  const handleCloseNodeGeometryModal = () => {
    showEditNodeGeometryModal.value = false;
    nodeToEditGeometry.value = null;
  };

  return {
    // State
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
    showEditNodeGeometryModal,
    nodeToEditGeometry,

    // Actions
    openEditInstanceModalFromNode,
    openScriptInstanceModal,
    openEditRequestNameModal,
    openHeadersInstanceModal,
    openBodyInstanceModal,
    openEditRequestNodeModal,
    openEditNodeGeometryModal,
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
    handleSaveNodeGeometry,
    handleCloseNodeGeometryModal,
  };
}

