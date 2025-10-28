<template>
  <Modal @close="uiStore.closeAllModals">
    <template #header>
      <h2>{{ title }}</h2>
    </template>

    <input type="text" v-model="searchText" placeholder="Поиск..." class="search-input" />

    <div class="columns-wrapper">
      <div class="column" v-for="column in columns" :key="column.type">
        <h3>{{ column.title }}</h3>
        <button @click="column.createAction">Создать</button>
        <ul>
          <li v-for="instance in filteredInstances(column.type)" :key="instance.id">
            <span>
              <template v-if="column.type === 'request-name' && instance.data?.stepType">
                [{{ instance.data.stepType }}]
              </template>
              {{ instance.name }}
            </span>
            <div class="actions">
              <button
                @click="moveItemUp(instance, column.type)"
                :disabled="isFirstItem(instance, column.type)"
                title="Переместить вверх"
              >
                ⬆️
              </button>
              <button
                @click="moveItemDown(instance, column.type)"
                :disabled="isLastItem(instance, column.type)"
                title="Переместить вниз"
              >
                ⬇️
              </button>
              <button @click="column.editAction(instance)" title="Редактировать">
                ✏️
              </button>
              <button @click="goToElement(instance)" title="Перейти к элементу">
                ➡️
              </button>
              <button v-if="column.showAddToCanvas" @click="addItemToSidebar(instance)" title="Добавить на холст">
                +
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </Modal>
</template>

<script setup>
import { ref, computed } from 'vue';
import Modal from '../common/Modal.vue';
import { useUiStore } from '../../stores/uiStore';
import { useDataStore } from '../../stores/dataStore';

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  columns: {
    type: Array,
    required: true,
  },
});

const uiStore = useUiStore();
const dataStore = useDataStore();

const searchText = ref('');

const addItemToSidebar = (instance) => {
  uiStore.addItemToSidebar(instance);
};

const goToElement = async (instance) => {
  const elements = await dataStore.fetchElementsByInstanceId(instance.id);
  if (elements && elements.length > 0) {
    uiStore.enterGoToMode(elements);
    uiStore.closeAllModals();
  } else {
    alert('Не найдено элементов для этого экземпляра.');
  }
};

const filteredInstances = computed(() => (columnType) => {
  if (!searchText.value) {
    // Sort instances by order before returning
    return [...dataStore.instances[columnType]].sort((a, b) => b.order - a.order);
  }
  const searchLower = searchText.value.toLowerCase();
  return [...dataStore.instances[columnType]]
    .filter(instance => instance.name.toLowerCase().includes(searchLower))
    .sort((a, b) => b.order - a.order);
});

const isFirstItem = computed(() => (instance, columnType) => {
  const instancesList = filteredInstances.value(columnType);
  return instancesList.indexOf(instance) === 0;
});

const isLastItem = computed(() => (instance, columnType) => {
  const instancesList = filteredInstances.value(columnType);
  return instancesList.indexOf(instance) === instancesList.length - 1;
});

const moveItemUp = (instance, columnType) => {
  dataStore.reorderInstance(instance, columnType, 'down');
};

const moveItemDown = (instance, columnType) => {
  dataStore.reorderInstance(instance, columnType, 'up');
};

</script>

<style scoped>
.search-input {
  width: calc(100% - 20px);
  padding: 8px 10px;
  margin: 0 10px 15px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}

.columns-wrapper {
  display: flex;
  gap: 20px;
}
.column {
  flex: 1;
  border: 1px solid #eee;
  padding: 10px;
  border-radius: 4px;
  min-width: 200px;
}
ul {
  list-style-type: none;
  padding: 0;
  margin-top: 10px;
}
li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px;
  border-bottom: 1px solid #eee;
}
.actions {
  display: flex;
  gap: 5px;
}
.actions button {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
}
</style>
