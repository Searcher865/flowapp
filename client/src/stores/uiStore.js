import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useDataStore } from './dataStore';
import { useElementsStore } from './elementsStore'; // Import elements store
import api from '../services/api';
import socketService from '../services/socketService'; // Import socket service
import { useTestCaseTreeStore } from './testCaseTreeStore';

export const useUiStore = defineStore('ui', () => {
  const isSidebarOpen = ref(false);
  const activeManagementModal = ref(null); // 'scripts', 'data', or 'structure'
  const isScriptInstanceModalOpen = ref(false);
  const isTestCasesModalOpen = ref(false); // New ref for Test Cases Modal
  const isEnvironmentsModalOpen = ref(false);
  const isRelatedTestCasesModalOpen = ref(false); // New ref for Related Test Cases Modal
  const currentElementId = ref(null); // Stores the element ID for the Related Test Cases Modal
  const currentInstanceId = ref(null); // Stores the instance ID for the Related Test Cases Modal
  const selectedEdgeId = ref(null);
  const isRelatedTestCasesByEdgeModalOpen = ref(false);
  const isBuildingTestCase = ref(false); // New ref for test case building mode
  const currentBuildingTestCaseId = ref(null); // New ref for the ID of the test case being built
  const currentBuildingTestCaseName = ref(''); // New ref for the name of the test case being built
  const testCaseSequenceNumbers = ref({}); // New ref to store nodeId -> sequenceNumber
  const currentTestCase = ref(null); // Holds the full test case object
  const testCaseError = ref(null);
  const activeEnvironmentId = ref(localStorage.getItem('activeEnvironmentId') || null);
  const activeGlobalEnvironmentId = ref(localStorage.getItem('activeGlobalEnvironmentId') || null);
  
  // State for Runner Modal
  const isRunnerModalOpen = ref(false);
  const runnerLogOutput = ref('');
  const isRunComplete = ref(false);
  const reportUrl = ref(null);
  const testCasesForCollectionRun = ref([]); // New ref for selected test cases for collection run

  const globalEnvironments = ref([]); // New ref for global environments

  // State for Single Run Modal
  const isSingleRunModalOpen = ref(false);
  const singleRunRequestData = ref(null);
  const singleRunTestCaseId = ref(null);
  const singleRunTestCaseElementId = ref(null);
  const singleRunModalZIndex = ref(1000); // New ref for z-index
  const expandedTestCaseItems = ref(JSON.parse(localStorage.getItem('expandedTestCaseItems') || '[]'));
  const selectedTestCasesForRun = ref([]);
  const selectedTestCaseId = ref(null);
  const highlightedEdgeIds = ref([]); // New ref for storing IDs of edges to be highlighted

  const isEditTestCaseModalOpen = ref(false);
  const editingTestCase = ref(null);
  const isChangePasswordModalOpen = ref(false); // New ref for Change Password Modal

  const isGoToModeActive = ref(false);
  const goToElements = ref([]);
  const currentGoToIndex = ref(0);
  const currentZoom = ref(1);
  const isZoomLocked = ref(false);

  const currentScriptInstance = ref(null);
  const sidebarElements = ref([]);

  const dataStore = useDataStore();
  const elementsStore = useElementsStore(); // Get elements store instance
  const testCaseTreeStore = useTestCaseTreeStore();

  function setActiveEnvironment(id) {
    if (id && id !== 'null') {
      localStorage.setItem('activeEnvironmentId', id);
      activeEnvironmentId.value = id;
    } else {
      localStorage.removeItem('activeEnvironmentId');
      activeEnvironmentId.value = null;
    }
  }

  function setActiveGlobalEnvironment(id) {
    if (id && id !== 'null') {
      localStorage.setItem('activeGlobalEnvironmentId', id);
      activeGlobalEnvironmentId.value = id;
    } else {
      localStorage.removeItem('activeGlobalEnvironmentId');
      activeGlobalEnvironmentId.value = null;
    }
  }

  async function fetchGlobalEnvironments() {
    try {
      const response = await api.getAllEnvironments('globals');
      globalEnvironments.value = response.data.environments;
    } catch (error) {
      console.error('Error fetching global environments:', error);
    }
  }

  function toggleSidebar() {
    isSidebarOpen.value = !isSidebarOpen.value;
  }

  async function openScriptsModal() {
    await dataStore.fetchInstancesByType(['pre-script', 'post-script', 'code-block']);
    activeManagementModal.value = 'scripts';
  }

  async function openDataModal() {
    await dataStore.fetchInstancesByType(['request-name', 'headers', 'body']);
    activeManagementModal.value = 'data';
  }

  async function openStructureModal() {
    await dataStore.fetchInstancesByType(['request', 'folder']);
    activeManagementModal.value = 'structure';
  }

  function openTestCasesModal() { // New function to open Test Cases Modal
    isTestCasesModalOpen.value = true;
  }

  function openEnvironmentsModal() {
    isEnvironmentsModalOpen.value = true;
  }

  function openChangePasswordModal() {
    isChangePasswordModalOpen.value = true;
  }

  function closeChangePasswordModal() {
    isChangePasswordModalOpen.value = false;
  }

  async function startBuildingTestCase(id, name) {
    isBuildingTestCase.value = true;
    currentBuildingTestCaseId.value = id;
    currentBuildingTestCaseName.value = name;
    testCaseError.value = null;

    try {
      const response = await api.getTestCase(id);
      currentTestCase.value = response.data.testCase;
      rebuildSequenceState(currentTestCase.value);
    } catch (error) {
      console.error('Error fetching test case details:', error);
      testCaseError.value = error.message;
      testCaseSequenceNumbers.value = {};
      currentTestCase.value = null;
    }
  }

  function finishBuildingTestCase() {
    isBuildingTestCase.value = false;
    currentBuildingTestCaseId.value = null;
    currentBuildingTestCaseName.value = '';
    testCaseSequenceNumbers.value = {};
    testCaseError.value = null;
    currentTestCase.value = null;
  }

  async function addNodeToCurrentTestCase(nodeId, chosenParentSequenceNumber = null) {
    if (!isBuildingTestCase.value || !currentBuildingTestCaseId.value) {
      console.warn('Not in test case building mode or no test case selected.');
      return;
    }
    testCaseError.value = null;

    const nodeToAdd = elementsStore.getElementById(nodeId);

    try {
      const response = await api.addNodeToTestCase(currentBuildingTestCaseId.value, nodeId, chosenParentSequenceNumber);
      rebuildSequenceState(response.data.testCase);
    } catch (error) {
      console.error('Error adding node to test case:', error);
      testCaseError.value = error.message;
    }
  }

  // Helper function to rebuild the state after a mutation
  function rebuildSequenceState(testCase) {
    currentTestCase.value = testCase;
    const sequenceNumbers = {};
    function processElements(elements, parentSequence = null) {
        if (!elements) return;
        const allElements = [...(elements.folderElements || []), ...(elements.testcaseElements || [])];
        allElements.forEach(element => {
            const displaySequence = parentSequence ? `${parentSequence} (${element.sequenceNumber})` : element.sequenceNumber.toString();
            if (!sequenceNumbers[element.nodeId]) {
            sequenceNumbers[element.nodeId] = [];
            }
            sequenceNumbers[element.nodeId].push({ id: element._id, display: displaySequence, number: element.sequenceNumber });

            if (element.elements) {
                processElements(element.elements, element.sequenceNumber);
            }
        });
    }
    if (testCase && testCase.elements) {
      processElements(testCase.elements);
    }
    testCaseSequenceNumbers.value = sequenceNumbers;
  }

  async function removeElementById(elementId) {
    if (!isBuildingTestCase.value || !currentBuildingTestCaseId.value) return;

    const allElements = [
      ...(currentTestCase.value.elements.folderElements || []),
      ...(currentTestCase.value.elements.testcaseElements || [])
    ];
    const elementToRemove = allElements.find(el => el._id === elementId);
    if (elementToRemove) {
      const node = elementsStore.getElementById(elementToRemove.nodeId);
      if (node && node.type === 'folder') {
        testCaseTreeStore.isProcessingTree = true;
      }
    }

    try {
      const response = await api.removeElementById(currentBuildingTestCaseId.value, elementId);
      rebuildSequenceState(response.data.testCase);
    } catch (error) {
      console.error('Error removing element:', error);
      testCaseError.value = error.message;
    }
  }

  async function editElementById({ elementId, newNumber }) {
    if (!isBuildingTestCase.value || !currentBuildingTestCaseId.value) return;

    const allElements = [
      ...(currentTestCase.value.elements.folderElements || []),
      ...(currentTestCase.value.elements.testcaseElements || [])
    ];
    const elementToEdit = allElements.find(el => el._id === elementId);
    if (elementToEdit) {
      const node = elementsStore.getElementById(elementToEdit.nodeId);
      if (node && node.type === 'folder') {
        testCaseTreeStore.isProcessingTree = true;
      }
    }

    try {
      const response = await api.editElementById(currentBuildingTestCaseId.value, elementId, newNumber);
      rebuildSequenceState(response.data.testCase);
    } catch (error) {
      console.error('Error editing element:', error);
      testCaseError.value = error.message;
    }
  }

  async function generateEdgesForTestCase(testCaseId) {
    if (!testCaseId) return;
    try {
      const response = await api.generateEdgesForTestCase(testCaseId);
      const { newlyCreatedSteps, deletedSteps } = response.data; // Extract both lists

      if (newlyCreatedSteps && newlyCreatedSteps.length > 0) {
        const edgesToAdd = [];
        newlyCreatedSteps.forEach(edge => {
          const sourceNodeExists = elementsStore.getElementById(edge.source);
          const targetNodeExists = elementsStore.getElementById(edge.target);

          if (sourceNodeExists && targetNodeExists) {
            edgesToAdd.push(edge);
          }
        });

        if (edgesToAdd.length > 0) {
          elementsStore.addElements(edgesToAdd);
          socketService.sendMessage({ type: 'elementsAdded', payload: edgesToAdd });
        }
      }

      if (deletedSteps && deletedSteps.length > 0) {
        const deletedStepIds = deletedSteps.map(step => step.id);
        elementsStore.removeElementsById(deletedStepIds);
        socketService.sendMessage({ type: 'elementsDeleted', payload: { ids: deletedStepIds } });
      }

    } catch (error) {
      console.error('Error generating edges for test case:', error);
      testCaseError.value = error.message;
    }
  }

  async function openRelatedTestCasesModal(elementId) {
    currentElementId.value = elementId;
    const element = elementsStore.getElementById(elementId);
    if (element && element.instanceId) {
      currentInstanceId.value = element.instanceId;
    } else {
      currentInstanceId.value = null;
    }
    isRelatedTestCasesModalOpen.value = true;
  }

  function closeRelatedTestCasesModal() {
    isRelatedTestCasesModalOpen.value = false;
    currentElementId.value = null;
    currentInstanceId.value = null;
  }

  function setSelectedEdgeId(edgeId) {
    selectedEdgeId.value = edgeId;
    currentElementId.value = null; // Clear other selections
    currentInstanceId.value = null;
  }

  function clearSelectedEdgeId() {
    selectedEdgeId.value = null;
  }

  function openRelatedTestCasesForEdge() {
    isRelatedTestCasesByEdgeModalOpen.value = true;
  }

  function closeRelatedTestCasesByEdgeModal() {
    isRelatedTestCasesByEdgeModalOpen.value = false;
    clearSelectedEdgeId();
  }

  function closeAllModals() {
    activeManagementModal.value = null;
    isScriptInstanceModalOpen.value = false;
    isTestCasesModalOpen.value = false;
    isEnvironmentsModalOpen.value = false;
    isRelatedTestCasesModalOpen.value = false;
    isRelatedTestCasesByEdgeModalOpen.value = false;
    isRunnerModalOpen.value = false;
    isChangePasswordModalOpen.value = false; // Close change password modal
    currentScriptInstance.value = null;
  }

  function addNewElementToSidebar(type) {
    const id = `sidebar-element-${Date.now()}-${Math.random()}`;
    const element = { id, type, label: type === 'request' ? 'Запрос (Request)' : 'Папка (Folder)', icon: type === 'request' ? '📄' : '📁' };
    sidebarElements.value.push(element);
  }

  function addItemToSidebar(instance) {
    const id = `sidebar-element-${Date.now()}-${Math.random()}`;
    const element = {
      id,
      type: instance.type,
      label: instance.name,
      icon: instance.type === 'request-name' ? '⚪' : '📄',
      data: { 
        instanceId: instance.id,
        name: instance.name,
      },
    };
    sidebarElements.value.push(element);
  }

  function removeElementFromSidebar(id) {
    sidebarElements.value = sidebarElements.value.filter(el => el.id !== id);
  }



  function openScriptInstanceModal(instance) {
    currentScriptInstance.value = instance;
    isScriptInstanceModalOpen.value = true;
  }

  function closeScriptInstanceModal() {
    isScriptInstanceModalOpen.value = false;
    currentScriptInstance.value = null;
  }

  // --- Runner Actions ---
  function openRunnerModal(testCases = []) {
    isTestCasesModalOpen.value = false;
    runnerLogOutput.value = '';
    isRunComplete.value = false;
    reportUrl.value = null;
    isRunnerModalOpen.value = true;
    testCasesForCollectionRun.value = testCases;
  }

  function closeRunnerModal() {
    isRunnerModalOpen.value = false;
    reportUrl.value = null;
    testCasesForCollectionRun.value = [];
  }

  function appendRunnerLog(chunk) {
    runnerLogOutput.value += chunk;
  }

  function clearRunnerLog() {
    runnerLogOutput.value = '';
  }

  function setRunComplete(status, url = null) {
    isRunComplete.value = status;
    reportUrl.value = url;
  }

  // --- Single Request Runner Actions ---
  function openSingleRunModal() {
    isSingleRunModalOpen.value = true;
    runnerLogOutput.value = '';
    isRunComplete.value = false;
    singleRunModalZIndex.value = 1001;
  }

  function closeSingleRunModal() {
    isSingleRunModalOpen.value = false;
    singleRunRequestData.value = null;
    singleRunTestCaseId.value = null;
    singleRunModalZIndex.value = 1000;
    runnerLogOutput.value = '';
    isRunComplete.value = false;
    reportUrl.value = null;
  }

  async function prepareAndOpenSingleRunModal(payload) {
    openSingleRunModal();
    try {
      const response = await api.prepareSingleRequest(payload);
      singleRunRequestData.value = response.data;
      singleRunTestCaseId.value = payload.testCaseId;
      singleRunTestCaseElementId.value = payload.testCaseElementId;
    } catch (error) {
      console.error('Failed to prepare single request:', error);
      appendRunnerLog(`Ошибка подготовки запроса: ${error.message}`);
      setRunComplete(true);
    }
  }

  async function executeSingleRun() {
    if (!singleRunRequestData.value || !activeEnvironmentId.value || !socketService.socketId || !singleRunTestCaseId.value) {
      appendRunnerLog('Ошибка: Отсутствуют необходимые данные для запуска (окружение или сокет).');
      setRunComplete(true);
      return;
    }

    const payload = {
      environmentId: activeEnvironmentId.value,
      globalsEnvironmentId: activeGlobalEnvironmentId.value,
      socketId: socketService.socketId,
      testCaseElementId: singleRunTestCaseElementId.value, 
      testCaseId: singleRunTestCaseId.value
    };

    try {
      await api.runSingleRequest(payload);
    } catch (err) {
      console.error('Failed to start single request run:', err);
      appendRunnerLog(`Ошибка запуска: ${err.message}`);
      setRunComplete(true);
    }
  }

  function addExpandedItem(id) {
    if (!expandedTestCaseItems.value.includes(id)) {
      expandedTestCaseItems.value.push(id);
      localStorage.setItem('expandedTestCaseItems', JSON.stringify(expandedTestCaseItems.value));
    }
  }

  function removeExpandedItem(id) {
    const index = expandedTestCaseItems.value.indexOf(id);
    if (index > -1) {
      expandedTestCaseItems.value.splice(index, 1);
      localStorage.setItem('expandedTestCaseItems', JSON.stringify(expandedTestCaseItems.value));
    }
  }

  function clearExpandedItems() {
    expandedTestCaseItems.value = [];
    localStorage.removeItem('expandedTestCaseItems');
  }

  function addSelectedTestCaseForRun(id) {
    if (!selectedTestCasesForRun.value.includes(id)) {
      selectedTestCasesForRun.value.push(id);
    }
  }

  function removeSelectedTestCaseForRun(id) {
    const index = selectedTestCasesForRun.value.indexOf(id);
    if (index > -1) {
      selectedTestCasesForRun.value.splice(index, 1);
    }
  }

  function clearSelectedTestCasesForRun() {
    selectedTestCasesForRun.value = [];
  }

  function openEditTestCaseModal(testCase) {
    editingTestCase.value = { id: testCase.nodeData.testcaseID, name: testCase.nodeData.name };
    isEditTestCaseModalOpen.value = true;
  }

  function closeEditTestCaseModal() {
    isEditTestCaseModalOpen.value = false;
    editingTestCase.value = null;
  }

  function toggleSelectedTestCase(testCaseId) {
    if (selectedTestCaseId.value === testCaseId) {
      selectedTestCaseId.value = null;
    } else {
      selectedTestCaseId.value = testCaseId;
    }
  }

  function clearSelectedTestCase() {
    selectedTestCaseId.value = null;
  }

  function setHighlightedEdgeIds(ids) {
    highlightedEdgeIds.value = ids;
  }

  function clearHighlightedEdgeIds() {
    highlightedEdgeIds.value = [];
  }

  function setCurrentZoom(zoom) {
    currentZoom.value = zoom;
  }

  function toggleZoomLock() {
    isZoomLocked.value = !isZoomLocked.value;
  }

  function enterGoToMode(elements) {
    if (elements && elements.length > 0) {
      isGoToModeActive.value = true;
      goToElements.value = elements;
      currentGoToIndex.value = 0;
    }
  }

  function exitGoToMode() {
    isGoToModeActive.value = false;
    goToElements.value = [];
    currentGoToIndex.value = 0;
  }

  function goToNextElement() {
    if (currentGoToIndex.value < goToElements.value.length - 1) {
      currentGoToIndex.value++;
    }
  }

  function goToPreviousElement() {
    if (currentGoToIndex.value > 0) {
      currentGoToIndex.value--;
    }
  }

  return {
    isSidebarOpen,
    activeManagementModal,
    isTestCasesModalOpen,
    isEnvironmentsModalOpen,
    isRelatedTestCasesModalOpen,
    isRunnerModalOpen,
    isSingleRunModalOpen,
    isEditTestCaseModalOpen,
    editingTestCase,
    isChangePasswordModalOpen, // Include in returned properties
    testCasesForCollectionRun,
    isBuildingTestCase,
    currentBuildingTestCaseId,
    currentBuildingTestCaseName,
    currentElementId,
    currentInstanceId,
    testCaseSequenceNumbers,
    currentTestCase,
    testCaseError,
    activeEnvironmentId,
    activeGlobalEnvironmentId,
    runnerLogOutput,
    isRunComplete,
    reportUrl,
    singleRunRequestData,
    singleRunTestCaseId,
    singleRunTestCaseElementId,
    singleRunModalZIndex,
    expandedTestCaseItems,
    selectedTestCasesForRun,
    selectedTestCaseId,
    highlightedEdgeIds,
    isGoToModeActive,
    goToElements,
    currentGoToIndex,
    currentZoom,
    isZoomLocked,
    currentScriptInstance,
    sidebarElements,
    globalEnvironments,
    toggleSidebar,
    openScriptsModal,
    openDataModal,
    openTestCasesModal,
    openStructureModal,
    openEnvironmentsModal,
    openChangePasswordModal, // Include in returned properties
    closeChangePasswordModal, // Include in returned properties
    openRelatedTestCasesModal,
    closeRelatedTestCasesModal,
    selectedEdgeId,
    isRelatedTestCasesByEdgeModalOpen,
    setSelectedEdgeId,
    clearSelectedEdgeId,
    openRelatedTestCasesForEdge,
    closeRelatedTestCasesByEdgeModal,
    setActiveEnvironment,
    setActiveGlobalEnvironment,
    fetchGlobalEnvironments,
    openRunnerModal,
    closeRunnerModal,
    appendRunnerLog,
    clearRunnerLog,
    setRunComplete,
    prepareAndOpenSingleRunModal,
    closeSingleRunModal,
    executeSingleRun,
    startBuildingTestCase,
    finishBuildingTestCase,
    addNodeToCurrentTestCase,
    removeElementById,
    editElementById,
    generateEdgesForTestCase,
    closeAllModals,
    removeElementFromSidebar,
    addItemToSidebar,
    openScriptInstanceModal,
    closeScriptInstanceModal,
    addExpandedItem,
    removeExpandedItem,
    clearExpandedItems,
    addSelectedTestCaseForRun,
    removeSelectedTestCaseForRun,
    clearSelectedTestCasesForRun,
    openEditTestCaseModal,
    closeEditTestCaseModal,
    toggleSelectedTestCase,
    clearSelectedTestCase,
    setHighlightedEdgeIds,
    clearHighlightedEdgeIds,
    setCurrentZoom,
    toggleZoomLock,
    enterGoToMode,
    exitGoToMode,
    goToNextElement,
    goToPreviousElement,
  };
});
