<template>
  <div v-if="uiStore.isChangePasswordModalOpen" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <h2>Сменить пароль</h2>
      <form @submit.prevent="submitChangePassword">
        <div class="form-group">
          <label for="old-password">Старый пароль</label>
          <div class="password-input">
            <input :type="oldPasswordVisible ? 'text' : 'password'" id="old-password" v-model="oldPassword" required>
            <button type="button" @click="toggleOldPasswordVisibility">👁</button>
          </div>
        </div>
        <div class="form-group">
          <label for="new-password">Новый пароль</label>
          <div class="password-input">
            <input :type="newPasswordVisible ? 'text' : 'password'" id="new-password" v-model="newPassword" required>
            <button type="button" @click="toggleNewPasswordVisibility">👁</button>
          </div>
        </div>
        <div class="form-group">
          <label for="confirm-password">Подтвердите Новый пароль</label>
          <div class="password-input">
            <input :type="confirmPasswordVisible ? 'text' : 'password'" id="confirm-password" v-model="confirmPassword" required>
            <button type="button" @click="toggleConfirmPasswordVisibility">👁</button>
          </div>
        </div>
        <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
        <div class="modal-actions">
          <button type="submit">Сохранить</button>
          <button type="button" @click="closeModal">Отменить</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useUiStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';

const uiStore = useUiStore();
const authStore = useAuthStore();

const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const errorMessage = ref('');

const oldPasswordVisible = ref(false);
const newPasswordVisible = ref(false);
const confirmPasswordVisible = ref(false);

const toggleOldPasswordVisibility = () => oldPasswordVisible.value = !oldPasswordVisible.value;
const toggleNewPasswordVisibility = () => newPasswordVisible.value = !newPasswordVisible.value;
const toggleConfirmPasswordVisibility = () => confirmPasswordVisible.value = !confirmPasswordVisible.value;

const closeModal = () => {
  uiStore.closeChangePasswordModal();
  resetForm();
};

const resetForm = () => {
  oldPassword.value = '';
  newPassword.value = '';
  confirmPassword.value = '';
  errorMessage.value = '';
  oldPasswordVisible.value = false;
  newPasswordVisible.value = false;
  confirmPasswordVisible.value = false;
};

const submitChangePassword = async () => {
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'Новые пароли не совпадают';
    return;
  }

  try {
    await authStore.changePassword(oldPassword.value, newPassword.value);
    closeModal();
    // The user will be logged out by the backend, so we just need to redirect to login
    // This is handled in the authStore
  } catch (error) {
    errorMessage.value = error.message || 'Произошла ошибка при смене пароля';
  }
};
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  width: 400px;
}

.form-group {
  margin-bottom: 15px;
}

.password-input {
  position: relative;
}

.password-input input {
  width: calc(100% - 40px);
}

.password-input button {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  width: 40px;
  background: none;
  border: 1px solid #ccc;
  cursor: pointer;
}

.error-message {
  color: red;
  margin-bottom: 15px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
