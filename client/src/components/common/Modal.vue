
<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <slot name="header">Default Header</slot>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>
      <div class="modal-body">
        <slot></slot>
      </div>
      <div class="modal-footer">
        <slot name="footer"></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  zIndex: {
    type: Number,
    default: 1000,
  },
});
defineEmits(['close']);
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: v-bind(zIndex);
}
.modal-content {
  background: white;
  border-radius: 8px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.3);
  width: 95vw; /* Full width with some margin */
  height: 90vh; /* Full height with some margin */
  display: flex;
  flex-direction: column;
  overflow: hidden; /* Prevent the whole content from overflowing */
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #eee;
  padding: 15px 20px;
  flex-shrink: 0; /* Prevent header from shrinking */
}
.modal-header .close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
}
.modal-body {
  padding: 20px;
  overflow-y: auto; /* Enable vertical scrolling ONLY for the body */
  flex-grow: 1; /* Allow body to take up available space */
}
.modal-footer {
  border-top: 1px solid #eee;
  padding: 15px 20px;
  text-align: right;
  flex-shrink: 0; /* Prevent footer from shrinking */
}
</style>
