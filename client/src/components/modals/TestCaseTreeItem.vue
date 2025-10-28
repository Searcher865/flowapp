<template>
  <div class="tree-item">
    <div class="item-content">
      <!-- Иконка для расширения/сворачивания -->
      <span v-if="canHaveChildren" class="icon" v-html="isExpanded ? '&#9660;' : '&#9658;'" @click="toggleExpand"></span>
      <span v-else class="icon-placeholder"></span>
      
      <!-- Иконка типа элемента -->
      <span v-if="item.nodeData.type === 'folder'" class="icon">&#128193;</span>
      <span v-if="item.nodeData.type === 'testcase'" class="icon">&#128220;</span>
      
      <span class="name" @click="toggleExpand" :class="{ 'deleted': isDeleted }">{{ item.nodeData.name }}</span>

      <!-- Действия для тест-кейсов -->
      <div v-if="item.nodeData.type === 'testcase'" class="actions">
        <input
          type="checkbox"
          :id="`checkbox-${item.nodeId}`"
          :checked="uiStore.selectedTestCasesForRun.includes(item.nodeId)"
          @change="handleCheckboxChange(item.nodeId, $event.target.checked)"
          :disabled="isDeleted"
        />
        <label :for="`checkbox-${item.nodeId}`"></label>
        <button @click.stop="$emit('assemble', item)" class="assemble-button"
          :class="{ 'building-active': uiStore.isBuildingTestCase && uiStore.currentBuildingTestCaseId === item.nodeId }"
          :disabled="isDeleted || (uiStore.isBuildingTestCase && uiStore.currentBuildingTestCaseId !== item.nodeId)">
          {{ uiStore.isBuildingTestCase && item.nodeId === uiStore.currentBuildingTestCaseId ? 'Завершить' : 'Собрать' }}
        </button>
        <button @click.stop="$emit('duplicate', { id: item.nodeData.testcaseID, parentPathHash: item.parentPathHash })" class="duplicate-button" :disabled="isDeleted">Дублировать</button>
        <button @click.stop="$emit('edit', item)" class="edit-button" :disabled="isDeleted">Ред.</button>
        <button 
          @click.stop="$emit('select', item)" 
          class="select-button"
          :class="{ 'selected': uiStore.selectedTestCaseId === item.nodeId }"
          :disabled="isDeleted"
        >
          {{ uiStore.selectedTestCaseId === item.nodeId ? 'Выбрано' : 'Выбрать' }}
        </button>                        <button @click.stop="$emit('delete', item.nodeId)" class="delete-button" :disabled="isDeleted">Удалить</button>      </div>
    </div>

    <!-- Блок для дочерних элементов -->
    <div v-if="isExpanded && canHaveChildren" class="item-children">
      <!-- Лоадер во время загрузки -->
      <div v-if="isLoading" class="loader-wrapper">
        <span class="loader"></span>Загрузка...
      </div>
      <!-- Рекурсивный вызов для дочерних элементов -->
      <TestCaseTreeItem
        v-else-if="item.nodeData.type === 'folder'"
        v-for="child in children"
        :key="child._id"
        :item="child"
        @delete="$emit('delete', $event)"
        @assemble="$emit('assemble', $event)"
        @duplicate="$emit('duplicate', $event)"
        @edit="$emit('edit', $event)"
        @select="$emit('select', $event)"
        @run-single="$emit('run-single', $event)"
      />
      <TestCaseDetails v-if="item.nodeData.type === 'testcase' && detailsStore.details[item.nodeData.testcaseID]" :details="detailsStore.details[item.nodeData.testcaseID]" @run-single="$emit('run-single', $event); console.log('[TestCaseTreeItem] Re-emitting run-single', $event);" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue';
import { useUiStore } from '../../stores/uiStore';
import { useTestCaseDetailsStore } from '../../stores/testCaseDetailsStore';
import TestCaseDetails from './TestCaseDetails.vue';

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const emits = defineEmits(['delete', 'assemble', 'duplicate', 'edit', 'select', 'run-single']);

const treeStore = inject('treeStore');
const uiStore = useUiStore();
const detailsStore = useTestCaseDetailsStore();
const isLoading = ref(false); // Локальное состояние загрузки
const isExpanded = ref(false);
const isDeleted = computed(() => props.item.isDeleted);

// Определяем, может ли узел иметь дочерние элементы
const canHaveChildren = computed(() => {
    return props.item.nodeData.type === 'folder' || props.item.nodeData.type === 'testcase';
});

// Получаем дочерние элементы из хранилища
const children = computed(() => {
  console.log(`[TestCaseTreeItem] Computed children for ${props.item.nodeData.name} (${props.item._id}):`, treeStore.value.childrenMap[props.item._id], treeStore.value.nodes);
  const childIds = treeStore.value.childrenMap[props.item._id] || [];
  return childIds.map(id => treeStore.value.nodes[id]).filter(Boolean); // Filter out any undefined nodes
});

onMounted(() => {
  if (uiStore.expandedTestCaseItems.includes(props.item._id)) {
    if (!isExpanded.value) {
      toggleExpand();
    }
  }
});

// Функция для переключения состояния свернут/развернут
const toggleExpand = async () => {
  console.log(`[TestCaseTreeItem] toggleExpand called for:`, props.item.nodeData.name, props.item._id);
  console.log(`[TestCaseTreeItem] Initial isExpanded:`, isExpanded.value);

  if (!canHaveChildren.value) {
    console.log(`[TestCaseTreeItem] Cannot have children, returning.`);
    return;
  }

  isExpanded.value = !isExpanded.value;

  if (isExpanded.value) {
    uiStore.addExpandedItem(props.item._id);
  } else {
    uiStore.removeExpandedItem(props.item._id);
  }

  console.log(`[TestCaseTreeItem] After toggle, isExpanded:`, isExpanded.value);

  if (isExpanded.value) { // If it was not expanded, and now it is
    if (props.item.nodeData.type === 'testcase') {
      console.log(`[TestCaseTreeItem] Fetching details for testcase:`, props.item.nodeData.testcaseID);
      await detailsStore.fetchDetails(props.item.nodeData.testcaseID);
      console.log(`[TestCaseTreeItem] Fetched details for ${props.item.nodeData.testcaseID}:`, detailsStore.details[props.item.nodeData.testcaseID]);
      console.log(`[TestCaseTreeItem] Current detailsStore.details:`, detailsStore.details);
    } else { // Always force fetch children when expanding a folder
            console.log(`[TestCaseTreeItem] Fetching children for folder:`, props.item._id);
            isLoading.value = true;
            try {
              await treeStore.value.forceFetchChildrenByHash(props.item._id);
              console.log(`[TestCaseTreeItem] Fetched children for ${props.item._id}. Children count:`, children.value.length);
            } catch (error) {
              console.error(`[TestCaseTreeItem] Error fetching children:`, error);
            } finally {
              isLoading.value = false;
            }
          }
        }
      };
      
      const handleCheckboxChange = (id, isChecked) => {
        if (isChecked) {
          uiStore.addSelectedTestCaseForRun(id);
        } else {
          uiStore.removeSelectedTestCaseForRun(id);
        }
      };
      
      </script>
      
      <style scoped>
      .tree-item {
        padding-left: 20px;
      }
      .item-content {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px;
        border-radius: 4px;
        cursor: pointer;
      }
      .item-content:hover {
        background-color: #f0f0f0;
      }
      .icon {
        width: 24px;
        text-align: center;
      }
      .icon-placeholder {
          width: 24px;
      }
      .name {
        flex-grow: 1;
      }
      .name.deleted {
        text-decoration: line-through;
      }
      .actions {
        display: flex;
        gap: 10px;
      }
      .actions .delete-button {
        background-color: #ffcccc;
        border-color: #ff9999;
        color: #333;
        padding: 5px 10px;
        border-radius: 4px;
        cursor: pointer;
        border: 1px solid;
      }
      
      .actions .assemble-button {
        background-color: #ccffcc;
        border-color: #99ff99;
        color: #333;
        padding: 5px 10px;
        border-radius: 4px;
        cursor: pointer;
        border: 1px solid;
      }
      .actions .assemble-button.building-active {
        background-color: #ffebcc;
        border-color: #ffcc99;
      }
      
      .actions .duplicate-button, .actions .edit-button, .actions .select-button {
        background-color: #ddeeff;
        border-color: #aabbcc;
        color: #333;
        padding: 5px 10px;
        border-radius: 4px;
        cursor: pointer;
        border: 1px solid;
      }
      
      .actions .select-button.selected {
        background-color: #cceeff;
        border-color: #99ddff;
      }
      
      .item-children {
        border-left: 1px solid #e0e0e0;
      }
      .loader-wrapper {
        padding: 10px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #888;
        margin-left: 20px;
      }
      
      .loader {
        width: 16px;
        height: 16px;
        border: 2px solid #f3f3f3;
        border-top: 2px solid #3498db;
        border-radius: 50%;
        animation: spin 1s linear infinite;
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