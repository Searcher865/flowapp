import { defineStore } from 'pinia';
import { ref } from 'vue';

const STORAGE_KEY = 'expandedTreeNodes';

export const useTestCaseTreeUiStore = defineStore('testCaseTreeUi', () => {
  const expandedIds = ref(new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')));

  function _saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(expandedIds.value)));
  }

  function addExpandedId(id) {
    if (!expandedIds.value.has(id)) {
      expandedIds.value.add(id);
      _saveState();
    }
  }

  function removeExpandedId(id) {
    if (expandedIds.value.has(id)) {
      expandedIds.value.delete(id);
      _saveState();
    }
  }

  function clearExpandedIds() {
    expandedIds.value.clear();
    _saveState();
  }

  return {
    expandedIds,
    addExpandedId,
    removeExpandedId,
    clearExpandedIds,
  };
});
