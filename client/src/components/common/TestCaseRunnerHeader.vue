<template>
  <div class="header-content">
    <h2>{{ title }}</h2>
    <span class="selected-count">Выбрано тест кейсов: {{ selectedTestCasesCount }}</span>
    <button @click="$emit('reset')" :disabled="selectedTestCasesCount === 0 || isLoading" class="reset-selection-button">Сбросить</button>
    <button @click="$emit('export')" :disabled="selectedTestCasesCount === 0 || isLoading" class="export-button">Экспорт</button>
    <button @click="$emit('exportPostman')" :disabled="isLoading" class="export-postman-button">Экспорт в Postman</button>
    <button @click="$emit('run')" :disabled="!activeEnvironmentId || isLoading" class="run-button">
      {{ isLoading ? 'Выполнение...' : 'Run collection' }}
    </button>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  selectedTestCasesCount: {
    type: Number,
    required: true,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  activeEnvironmentId: {
    type: String,
    default: null,
  },
});

defineEmits(['reset', 'run', 'export', 'exportPostman']);
</script>

<style scoped>
.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.run-button {
  background-color: #28a745;
  color: white;
  border: none;
}

.run-button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.selected-count {
  margin-left: auto; /* Pushes selected count to the right */
  margin-right: 10px;
  font-size: 0.9em;
  color: #555;
}

.reset-selection-button {
  padding: 8px 15px;
  background-color: #ffc107;
  color: #333;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  margin-right: 10px;
}

.reset-selection-button:disabled {
  background-color: #e0e0e0;
  cursor: not-allowed;
}

.export-button {
  padding: 8px 15px;
  background-color: #17a2b8; /* A distinct color for export */
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  margin-right: 10px;
}

.export-button:disabled {
  background-color: #e0e0e0;
  cursor: not-allowed;
}

.export-postman-button {
  padding: 8px 15px;
  background-color: #6c757d; /* A distinct color for export to Postman */
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  margin-right: 10px;
}

.export-postman-button:disabled {
  background-color: #e0e0e0;
  cursor: not-allowed;
}
</style>
