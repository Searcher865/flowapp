<template>
  <BaseModal
    :title="modalTitle"
    :is-editing="isEditMode"
    @save="onSave"
    @close="onClose"
    @delete="onDelete"
  >
    <div class="form-group">
      <label for="scriptName">{{ nameLabel }}:</label>
      <input type="text" id="scriptName" v-model="scriptName" />
    </div>

    <div class="form-group">
      <label>{{ contentLabel }}:</label>
      <div v-if="itemType === 'code-block'">
        <textarea v-model="codeBlockContent"></textarea>
      </div>
      <div v-else>
        <div v-for="(block, index) in scriptBlocks" :key="block.id" class="custom-block">
          <textarea v-model="block.text" :disabled="block.type === 'code-block'"></textarea>
          <div class="block-actions">
            <button @click="moveBlockUp(index)" :disabled="index === 0">↑</button>
            <button @click="moveBlockDown(index)" :disabled="index === scriptBlocks.length - 1">↓</button>
            <button @click="deleteBlock(index)" class="delete-button">-</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="itemType !== 'code-block'" class="script-blocks-actions">
      <button @click="addCustomBlock">Добавить костомный блок</button>
      <button @click="openCodeBlockSelectionModal">Добавить блок кода</button>
    </div>

    <h3>Блоки Вариаций:</h3>
    <div v-for="(block, index) in variationBlocks" :key="index" class="variation-block">
      <div class="variation-header">
        <div class="form-group">
          <label :for="`variationName-${index}`">Название вариации:</label>
          <input :id="`variationName-${index}`" type="text" v-model="block.name" />
        </div>
        <div class="variation-actions">
          <button @click="copyPlaceholder(block.name)">Копировать плэйсхолдер</button>
          <button @click="deleteVariationBlock(index)" class="delete-button">Удалить блок</button>
        </div>
      </div>
      <div class="code-grid">
        <div class="code-column">
          <label :for="`papiCode-${index}`">Код для PAPI:</label>
          <textarea :id="`papiCode-${index}`" v-model="block.papiCode"></textarea>
        </div>
        <div class="code-column">
          <label :for="`spaCode-${index}`">Код для SPA:</label>
          <textarea :id="`spaCode-${index}`" v-model="block.spaCode"></textarea>
        </div>
      </div>
    </div>
    <button @click="addVariationBlock">Добавить блок вариаций</button>
  </BaseModal>

  <CodeBlockSelectionModal
    v-if="isCodeBlockSelectionModalOpen"
    @close="closeCodeBlockSelectionModal"
    @select="handleCodeBlockSelect"
  />
</template>

<script setup>
import { ref, computed, defineProps, defineEmits, watch, onMounted } from 'vue';
import BaseModal from '../common/BaseModal.vue';
import CodeBlockSelectionModal from './CodeBlockSelectionModal.vue';
import { useFlowApiStore } from '../../stores/flowApiStore';

const props = defineProps({
  instance: Object, // The instance object if in edit mode
  itemType: String, // 'pre-script', 'post-script', or 'code-block'
});

const emits = defineEmits(['close', 'save', 'delete']);
const apiStore = useFlowApiStore();

const isEditMode = ref(!!props.instance);
const scriptName = ref(props.instance?.name || '');
const scriptBlocks = ref([]);
const codeBlockContent = ref(props.instance?.data?.content || ''); // For itemType 'code-block'
const variationBlocks = ref(props.instance?.data?.variations || []);
const isCodeBlockSelectionModalOpen = ref(false);

const modalTitle = computed(() => {
  const action = isEditMode.value ? 'Редактировать' : 'Создать';
  const type = props.itemType === 'code-block' ? 'Блок Кода' : 'Скрипт';
  return `${action} ${type}`;
});

const nameLabel = computed(() => {
  return props.itemType === 'code-block' ? 'Название блока' : 'Название скрипта';
});

const contentLabel = computed(() => {
  return props.itemType === 'code-block' ? 'Содержимое блока кода' : 'Содержимое скрипта';
});

const initializeBlocks = async () => {
  if (props.itemType === 'code-block') {
    codeBlockContent.value = props.instance?.data?.content || '';
  } else if (props.instance?.data?.blocks) {
    const fetchedBlocks = await Promise.all(props.instance.data.blocks.map(async (block) => {
      if (block.type === 'code-block' && block.codeBlockId) {
        const codeBlock = await apiStore.getInstance(block.codeBlockId);
        return { ...block, text: codeBlock?.data?.content || '' };
      } else {
        return block;
      }
    }));
    scriptBlocks.value = fetchedBlocks;
  } else if (props.instance?.data?.content) {
    scriptBlocks.value = [{ id: Date.now(), type: 'custom', text: props.instance.data.content, codeBlockId: null }];
  }
};

onMounted(() => {
  initializeBlocks();
});

const addCustomBlock = () => {
  scriptBlocks.value.push({ id: Date.now(), type: 'custom', text: '', codeBlockId: null });
};

const deleteBlock = (index) => {
  scriptBlocks.value.splice(index, 1);
};

const moveBlockUp = (index) => {
  if (index === 0) return;
  const item = scriptBlocks.value.splice(index, 1)[0];
  scriptBlocks.value.splice(index - 1, 0, item);
};

const moveBlockDown = (index) => {
  if (index >= scriptBlocks.value.length - 1) return;
  const item = scriptBlocks.value.splice(index, 1)[0];
  scriptBlocks.value.splice(index + 1, 0, item);
};

const openCodeBlockSelectionModal = () => {
  isCodeBlockSelectionModalOpen.value = true;
};

const closeCodeBlockSelectionModal = () => {
  isCodeBlockSelectionModalOpen.value = false;
};

const handleCodeBlockSelect = (selectedBlock) => {
  scriptBlocks.value.push({
    id: Date.now(),
    type: 'code-block',
    text: selectedBlock.data.content, // Display the content
    codeBlockId: selectedBlock.id, // Store the id
  });
  closeCodeBlockSelectionModal();
};

const addVariationBlock = () => {
  variationBlocks.value.push({ name: '', papiCode: '', spaCode: '' });
};

const deleteVariationBlock = (index) => {
  variationBlocks.value.splice(index, 1);
};

const copyPlaceholder = (name) => {
  const placeholder = `%%${name}%%`;
  navigator.clipboard.writeText(placeholder).then(() => {
    alert(`Плэйсхолдер ${placeholder} скопирован в буфер обмена`);
  });
};

const onSave = () => {
  if (scriptName.value.trim()) {
    let dataToSave;

    if (props.itemType === 'code-block') {
      dataToSave = {
        name: scriptName.value.trim(),
        type: props.itemType,
        data: {
          content: codeBlockContent.value,
          variations: variationBlocks.value,
        },
      };
    } else {
      const blocksToSave = scriptBlocks.value.map(block => {
        if (block.type === 'code-block') {
          return { id: block.id, type: 'code-block', codeBlockId: block.codeBlockId };
        } else {
          return { id: block.id, type: 'custom', text: block.text };
        }
      });

      dataToSave = {
        name: scriptName.value.trim(),
        type: props.itemType,
        data: {
          blocks: blocksToSave,
          variations: variationBlocks.value
        },
      };
    }
    emits('save', dataToSave);
    onClose();
  }
};

const onDelete = () => {
  if (props.instance && confirm('Вы уверены, что хотите удалить этот скрипт?')) {
    emits('delete', props.instance.id);
    onClose();
  }
};

const onClose = () => {
  emits('close');
};

watch(() => props.instance, (newInstance) => {
  isEditMode.value = !!newInstance;
  scriptName.value = newInstance?.name || '';
  initializeBlocks(); // Re-initialize blocks when instance changes
  variationBlocks.value = newInstance?.data?.variations || [];
});
</script>

<style scoped>
.custom-block {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.block-actions {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.block-actions button {
  padding: 2px 5px;
  line-height: 1;
}

.form-group {
  margin-bottom: 15px;
}
label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}
input[type="text"],
textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box;
}
textarea {
  min-height: 100px;
  resize: vertical;
}

.script-blocks-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.script-blocks-actions button,
.footer button {
  padding: 8px 15px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  background-color: #f0f0f0;
}

.script-blocks-actions button:hover,
.footer button:hover {
  background-color: #e0e0e0;
}

.delete-button {
  background-color: #ffcccc;
  border-color: #ff9999;
}

.delete-button:hover {
  background-color: #ff9999;
}

h3 {
  margin-top: 20px;
  margin-bottom: 10px;
}

.variation-block {
  border: 1px solid #e0e0e0;
  padding: 15px;
  margin-top: 15px;
  border-radius: 6px;
  background-color: #fafafa;
}

.variation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}

.variation-header .form-group {
  flex-grow: 1;
  margin-bottom: 0;
}

.variation-actions {
  display: flex;
  gap: 10px;
}

.code-grid {
  display: flex;
  gap: 20px;
  margin-top: 15px;
}

.code-column {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.code-column textarea {
  flex-grow: 1;
}
</style>