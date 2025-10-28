import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import apiService from '../services/api';
import { useElementsStore } from './elementsStore';
import socketService from '../services/socketService'; // Import socket service
import { useTestCaseTreeStore } from './testCaseTreeStore';
import { useTestCaseTree } from '../composables/useTestCaseTree.js'; // Import useTestCaseTree

export const useDataStore = defineStore('data', () => {
  const instances = ref({
    'request-name': [],
    headers: [],
    body: [],
    'pre-script': [],
    'post-script': [],
    'code-block': [],
    request: [],
    folder: [],
  });

  const testCases = ref([]); // New ref for test cases
  const testCasesByElement = ref([]); // New ref for test cases related to a specific element
  const testCasesByInstance = ref([]); // New ref for test cases related to a specific instance
  const allInstances = ref([]); // New ref for all instances

  const elementsStore = useElementsStore();

  // Filter states for test cases, now managed by dataStore
  const filterText = ref('');
  const selectedFilterTypes = ref([]);

  async function fetchInstancesByType(types) {
    //console.log('Fetching instances for types:', types);
    const validTypes = types.filter(type => type !== null && type !== undefined); // Filter out null/undefined types

    validTypes.forEach(type => {
      if (instances.value[type]) {
        instances.value[type] = [];
      }
    });

    if (validTypes.length === 0) {
      //console.log('No valid types to fetch instances for.');
      return;
    }

    const fetchedInstances = await apiService.getInstances({ type: validTypes });
    //console.log('Fetched instances:', fetchedInstances);
    fetchedInstances.forEach(instance => {
      if (instances.value[instance.type]) {
        const index = instances.value[instance.type].findIndex(i => i.id === instance.id);
        if (index === -1) {
          instances.value[instance.type].push(instance);
        }
      }
    });
    //console.log('Instances after update:', instances.value);
  }

  async function createInstance(instanceType, name, data = {}) {
    const newInstance = {
      type: instanceType,
      name,
      data,
    };
    const createdInstance = await apiService.createInstance(newInstance);
    if (createdInstance) {
      instances.value[instanceType].push(createdInstance);
    }
  }

  async function updateInstance(id, updateData) {
    const updatedInstance = await apiService.updateInstance(id, updateData);
    if (updatedInstance) {
      // Update local store immediately for the current client
      updateLocalInstance(updatedInstance); // Call the local update function

      // Broadcast the change to other clients
      socketService.sendMessage({ type: 'instanceUpdated', payload: updatedInstance });
    }
  }

  async function deleteInstance(id) {
    let instanceType = null;
    for (const type in instances.value) {
        if (instances.value[type].some(inst => inst.id === id)) {
            instanceType = type;
            break;
        }
    }

    if (!instanceType) {
        console.error(`Instance with id ${id} not found in dataStore.`);
        return;
    }

    const response = await apiService.deleteInstance(id);

    if (response && response.deletedElementIds && response.deletedElementIds.length > 0) {
        // Remove elements from the current client's canvas
        elementsStore.removeElementsById(response.deletedElementIds);

        // Broadcast the deletion to other clients
        socketService.sendMessage({ type: 'elementsDeleted', payload: { ids: response.deletedElementIds } });
    }

    // Remove the instance from the local list
    instances.value[instanceType] = instances.value[instanceType].filter(inst => inst.id !== id);
  }

  async function getInstance(id) {
    try {
      return await apiService.getInstance(id);
    } catch (error) {
      console.error(`Failed to fetch instance ${id}:`, error);
      return null;
    }
  }

  // --- Test Case Functions ---
  async function fetchTestCases() {
    try {
      const fetchedCases = await apiService.getAllTestCases();
      testCases.value = fetchedCases.data.testCases; // Corrected assignment
    } catch (error) {
      console.error('Failed to fetch test cases:', error);
    }
  }

  async function fetchTestCasesByElementId(elementId) {
    try {
      if (!elementId) {
        testCasesByElement.value = [];
        return;
      }
      const fetchedCases = await apiService.getTestCasesByElementId(elementId);
      testCasesByElement.value = fetchedCases.data.testCases;
    } catch (error) {
      console.error(`Failed to fetch test cases for element ${elementId}:`, error);
      testCasesByElement.value = [];
    }
  }

  async function fetchTestCasesByInstanceId(instanceId) {
    try {
      if (!instanceId) {
        testCasesByInstance.value = [];
        return;
      }
      const fetchedCases = await apiService.getTestCasesByInstanceId(instanceId);
      testCasesByInstance.value = fetchedCases.data.testCases;
    } catch (error) {
      console.error(`Failed to fetch test cases for instance ${instanceId}:`, error);
      testCasesByInstance.value = [];
    }
  }

  async function createTestCase(name, description = '') {
    try {
      const newTestCaseResponse = await apiService.createTestCase({ name, description });
      if (newTestCaseResponse && newTestCaseResponse.data && newTestCaseResponse.data.testCase) {
        testCases.value = [...testCases.value, newTestCaseResponse.data.testCase]; // Corrected assignment
        return newTestCaseResponse.data.testCase; // Return the created test case
      }
      return null;
    } catch (error) {
      console.error('Failed to create test case:', error);
    }
  }

  async function updateTestCase(id, updateData) {
    try {
      const response = await apiService.updateTestCase(id, updateData);
      if (response && response.data && response.data.testCase) {
        const updatedTestCase = response.data.testCase;
        const index = testCases.value.findIndex(tc => tc._id === updatedTestCase._id);
        if (index !== -1) {
          testCases.value[index] = updatedTestCase;
        }

        const testCaseTree = useTestCaseTreeStore();
        testCaseTree.updateNodeName(id, updatedTestCase.name);
      }
    } catch (error) {
      console.error(`Failed to update test case ${id}:`, error);
    }
  }

  async function deleteTestCase(id) {
    try {
      const response = await apiService.deleteTestCase(id);
      
      const testCaseTree = useTestCaseTreeStore();
      testCaseTree.markNodeAsDeleted(id);

      if (response && response.data && response.data.deletedEdgeIds && response.data.deletedEdgeIds.length > 0) {
        const elementsStore = useElementsStore();
        elementsStore.removeElementsById(response.data.deletedEdgeIds);
        socketService.sendMessage({ type: 'elementsDeleted', payload: { ids: response.data.deletedEdgeIds } });
      }
    } catch (error) {
      console.error(`Failed to delete test case ${id}:`, error);
    }
  }

  async function duplicateTestCase(id, parentPathHash) {
    try {
      const response = await apiService.duplicateTestCase(id);
      if (response && response.data && response.data.testCase) {
        testCases.value.push(response.data.testCase);

        if (parentPathHash) {
          const testCaseTree = useTestCaseTreeStore();
          await testCaseTree.forceFetchChildrenByHash(parentPathHash);
        }
      }
    } catch (error) {
      console.error(`Failed to duplicate test case ${id}:`, error);
    }
  }

  async function addNodeToTestCase(testCaseId, nodeId) {
    try {
      await apiService.addNodeToTestCase(testCaseId, nodeId);
      //console.log(`Node ${nodeId} added to test case ${testCaseId}`);
      // Optionally, update the local testCases ref if needed
    } catch (error) {
      console.error(`Failed to add node ${nodeId} to test case ${testCaseId}:`, error);
    }
  }

  function updateLocalInstance(updatedInstance) {
    //console.log('[dataStore] updateLocalInstance called with:', updatedInstance);
    if (!updatedInstance) return;
    const type = updatedInstance.type;
    if (!instances.value[type]) return;

    const elementsStore = useElementsStore(); // Get elementsStore instance

    const index = instances.value[type].findIndex(inst => inst.id === updatedInstance.id);
    if (index !== -1) {
      instances.value[type][index] = updatedInstance;
      instances.value[type] = [...instances.value[type]]; // Trigger reactivity
      // Notify elementsStore to update elements linked to this instance
      elementsStore.updateElementDataFromInstance(updatedInstance);
      //console.log('[dataStore] Called elementsStore.updateElementDataFromInstance.');
      // After updating the primary instance, update all its descendants
      elementsStore.updateDescendantNames(updatedInstance.id, this); // Pass 'this' (dataStore)
    } else {
      instances.value[type] = [...instances.value[type], updatedInstance];
      // Notify elementsStore to update elements linked to this instance (if any)
      elementsStore.updateElementDataFromInstance(updatedInstance);
      //console.log('[dataStore] Called elementsStore.updateElementDataFromInstance for new instance.');
      // After adding a new instance, update its descendants if any (though new instances usually don't have descendants yet)
      elementsStore.updateDescendantNames(updatedInstance.id, this); // Pass 'this' (dataStore)
    }
  }

  async function fetchMissingInstances(elements) {
    //console.log('[dataStore] Running fetchMissingInstances for', elements.length, 'elements.');
    const missingInstanceIds = [];
    elements.forEach(el => {
      if (el.instanceId) {
        const instanceType = el.type;
        if (instanceType && instances.value[instanceType]) { // Added check for instanceType
          const instanceExists = instances.value[instanceType].some(inst => inst.id === el.instanceId);
          if (!instanceExists) {
            //console.log(`[dataStore] Instance ${el.instanceId} of type ${instanceType} is missing.`);
            missingInstanceIds.push(el.instanceId);
          }
        } else if (instanceType) { // Only warn if instanceType is not null/undefined but not found in instances.value
            console.warn(`[dataStore] No store array found for instance type: ${instanceType}`);
        } else {
            console.warn(`[dataStore] Element ${el.id} has no valid type for instance ${el.instanceId}.`);
        }
      }
    });

    if (missingInstanceIds.length > 0) {
      //console.log('[dataStore] Fetching missing instances from API with IDs:', missingInstanceIds);
      const fetchedInstances = await apiService.getInstancesByIds(missingInstanceIds);
      //console.log('[dataStore] API returned:', fetchedInstances);
      if (fetchedInstances) {
        fetchedInstances.forEach(instance => {
          if (instance.type && instances.value[instance.type]) { // Added check for instance.type
            if (!instances.value[instance.type].some(i => i.id === instance.id)) {
              instances.value[instance.type] = [...instances.value[instance.type], instance];
              //console.log(`[dataStore] Added instance ${instance.id} to the store.`);
            }
          } else if (instance.type) { // Only warn if instance.type is not null/undefined but not found in instances.value
            console.warn(`[dataStore] Received instance of unknown type ${instance.type} from API.`);
          } else {
            console.warn(`[dataStore] Received instance with no valid type from API:`, instance);
          }
        });
      }
    } else {
        //console.log('[dataStore] No missing instances to fetch.');
    }
  }

  async function fetchAllInstances() {
    try {
      const fetchedInstances = await apiService.getAllInstances();
      allInstances.value = fetchedInstances;
    } catch (error) {
      console.error('Failed to fetch all instances:', error);
    }
  }

  async function reorderInstance(instanceToMove, columnType, direction) {
    const instancesList = instances.value[columnType];
    const index = instancesList.findIndex(inst => inst.id === instanceToMove.id);

    if (index === -1) {
        console.error('Instance not found in the list:', instanceToMove);
        return;
    }

    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= instancesList.length) {
        // Cannot move further up or down
        return;
    }

    // Get the instance to swap with
    const instanceToSwapWith = instancesList[targetIndex];

    // Perform the swap in the local array
    // Create a mutable copy to modify
    const newInstancesList = [...instancesList];
    [newInstancesList[index], newInstancesList[targetIndex]] = [newInstancesList[targetIndex], newInstancesList[index]];

    // Update the order properties of the two swapped instances
    const originalOrderOfInstanceToMove = instanceToMove.order;
    instanceToMove.order = instanceToSwapWith.order;
    instanceToSwapWith.order = originalOrderOfInstanceToMove;

    // Update the local store with the reordered list
    instances.value[columnType] = newInstancesList;

    // Persist changes to the backend
    try {
        await apiService.updateInstance(instanceToMove.id, { order: instanceToMove.order });
        await apiService.updateInstance(instanceToSwapWith.id, { order: instanceToSwapWith.order });
    } catch (error) {
        console.error('Failed to reorder instances on the backend:', error);
        // Optionally, revert local changes if backend update fails
        // This would involve swapping them back and resetting order
    }
  }

  async function fetchElementsByParentId(parentId) {
    try {
      const elements = await apiService.fetchChildrenByParentId(parentId);
      return elements;
    } catch (error) {
      console.error(`Failed to fetch elements for parent ${parentId}:`, error);
      return [];
    }
  }

  async function fetchElementsByInstanceId(instanceId) {
    try {
      const elements = await apiService.getElementsByInstanceId(instanceId);
      return elements;
    } catch (error) {
      console.error(`Failed to fetch elements for instance ${instanceId}:`, error);
      return [];
    }
  }

  async function getAncestors(elementId) {
    try {
      const ancestors = await apiService.getAncestors(elementId);
      return ancestors;
    } catch (error) {
      console.error(`Failed to fetch ancestors for element ${elementId}:`, error);
      return [];
    }
  }

  return {
    instances,
    testCases, // Expose testCases
    testCasesByElement, // Expose new ref
    testCasesByInstance, // Expose new ref
    allInstances, // Expose allInstances
    fetchInstancesByType,
    createInstance,
    updateInstance,
    updateLocalInstance,
    deleteInstance,
    getInstance,
    fetchTestCases, // Expose fetchTestCases
    fetchTestCasesByElementId, // Expose new action
    fetchTestCasesByInstanceId, // Expose new action
    createTestCase, // Expose createTestCase
    updateTestCase, // Expose updateTestCase
    deleteTestCase, // Expose deleteTestCase
    duplicateTestCase, // Expose duplicateTestCase
    addNodeToTestCase, // Expose addNodeToTestCase
    fetchMissingInstances,
    fetchAllInstances,
    reorderInstance, // Expose reorderInstance
    fetchElementsByParentId, // Expose fetchElementsByParentId
    fetchElementsByInstanceId, // Expose fetchElementsByInstanceId
    getAncestors, // Expose getAncestors
    filterText, // Expose filterText
    selectedFilterTypes, // Expose selectedFilterTypes
  };
});
