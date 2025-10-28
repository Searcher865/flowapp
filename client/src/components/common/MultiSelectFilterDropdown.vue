<template>
  <div class="multi-select-dropdown">
    <div class="selected-items" @click="toggleDropdown">
      {{ selectedLabels.length ? selectedLabels.join(', ') : 'Выберите фильтры' }}
    </div>
    <div v-if="isOpen" class="dropdown-content">
      <input type="text" v-model="searchText" placeholder="Поиск..." class="dropdown-search-input" />
      <div class="options-list">
        <div v-for="option in filteredOptions" :key="option.value" class="option-item">
          <input
            type="checkbox"
            :id="option.value"
            :value="option.value"
            v-model="localSelectedValues"
            @change="emitChange"
          />
          <label :for="option.value">{{ option.label }}</label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
  options: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: Array,
    default: () => [],
  },
});

const emits = defineEmits(['update:modelValue']);

const isOpen = ref(false);
const searchText = ref('');
const localSelectedValues = ref([...props.modelValue]);

const toggleDropdown = () => {
  isOpen.value = !isOpen.value;
};

const filteredOptions = computed(() => {
  if (!searchText.value) {
    return props.options;
  }
  const searchLower = searchText.value.toLowerCase();
  return props.options.filter(option =>
    option.label.toLowerCase().includes(searchLower)
  );
});

const selectedLabels = computed(() => {
  return props.options
    .filter(option => localSelectedValues.value.includes(option.value))
    .map(option => option.label);
});

const emitChange = () => {
  emits('update:modelValue', localSelectedValues.value);
};

// Sync internal state with external modelValue
watch(() => props.modelValue, (newValue) => {
  localSelectedValues.value = [...newValue];
});
</script>

<style scoped>
.multi-select-dropdown {
  position: relative;
  width: 100%;
}

.selected-items {
  border: 1px solid #ccc;
  padding: 8px;
  border-radius: 4px;
  cursor: pointer;
  background-color: #fff;
  min-height: 36px; /* Match input height */
  display: flex;
  align-items: center;
}

.dropdown-content {
  position: absolute;
  border: 1px solid #ccc;
  border-radius: 4px;
  background-color: #fff;
  width: 100%;
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  max-height: 200px;
  overflow-y: auto;
}

.dropdown-search-input {
  width: calc(100% - 16px);
  padding: 8px;
  margin: 8px;
  border: 1px solid #eee;
  border-radius: 4px;
}

.options-list {
  padding: 0 8px 8px 8px;
}

.option-item {
  display: flex;
  align-items: center;
  padding: 4px 0;
}

.option-item input[type="checkbox"] {
  margin-right: 8px;
}
</style>