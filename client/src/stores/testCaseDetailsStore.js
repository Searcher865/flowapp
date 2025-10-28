import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '../services/api';

export const useTestCaseDetailsStore = defineStore('testCaseDetails', () => {
  const details = ref({}); // Changed to an object
  const isLoading = ref(false);
  const error = ref(null);

  async function fetchDetails(testCaseId) {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await api.getTestCaseDetails(testCaseId);
      details.value[testCaseId] = response.data.details;
    } catch (e) {
      error.value = `Failed to fetch details for test case ${testCaseId}`;
      console.error(e);
    }
    finally {
      isLoading.value = false;
    }
  }

  function clearDetails() {
    details.value = {};
  }

  return {
    details,
    isLoading,
    error,
    fetchDetails,
    clearDetails,
  };
});