<template>
  <Modal @close="onClose">
    <template #header>
      <h2>Выбор блока кода</h2>
    </template>

    <div class="code-block-list">
      <div
        v-for="block in codeBlocks"
        :key="block.id"
        class="code-block-item"
        @click="selectBlock(block)"
      >
        {{ block.name }}
      </div>
    </div>

    <template #footer>
      <button @click="onClose">Отмена</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, onMounted, defineEmits } from 'vue';
import Modal from '../common/Modal.vue';
import { useFlowApiStore } from '../../stores/flowApiStore';

const emits = defineEmits(['close', 'select']);
const apiStore = useFlowApiStore();

const codeBlocks = ref([]);

onMounted(async () => {
  // This is a guess based on the existing api.js.
  // I might need to adjust this.
  const instances = await apiStore.getInstances({ type: ['code-block'] });
  codeBlocks.value = instances;
});

const selectBlock = (block) => {
  emits('select', block);
  onClose();
};

const onClose = () => {
  emits('close');
};
</script>

<style scoped>
.code-block-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.code-block-item {
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
}

.code-block-item:hover {
  background-color: #f0f0f0;
}
</style>
