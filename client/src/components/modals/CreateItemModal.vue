
<template>
  <Modal @close="onClose">
    <template #header>
      <h2>Создать {{ itemType }}</h2>
    </template>
    <div class="form-group">
      <label for="itemName">Название</label>
      <input type="text" id="itemName" v-model="itemName" />
    </div>
    <template #footer>
      <button @click="onSave">OK</button>
      <button @click="onClose">Отмена</button>
    </template>
  </Modal>
</template>

<script setup>
import { ref } from 'vue';
import Modal from '../common/Modal.vue';

const props = defineProps({
  itemType: String,
});

const emits = defineEmits(['close', 'create']);

const itemName = ref('');

const onSave = () => {
  if (itemName.value.trim()) {
    emits('create', itemName.value.trim());
    onClose();
  }
};

const onClose = () => {
  emits('close');
};
</script>

<style scoped>
.form-group {
  margin-bottom: 15px;
}
label {
  display: block;
  margin-bottom: 5px;
}
input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}
</style>
