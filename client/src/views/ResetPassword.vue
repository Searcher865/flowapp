<template>
  <div class="reset-password-container">
    <h2>Reset Password</h2>
    <form @submit.prevent="handleResetPassword">
      <div class="form-group">
        <label for="password">New Password</label>
        <input type="password" id="password" v-model="password" required>
      </div>
      <div class="form-group">
        <label for="passwordConfirm">Confirm New Password</label>
        <input type="password" id="passwordConfirm" v-model="passwordConfirm" required>
      </div>
      <button type="submit">Reset Password</button>
    </form>
    <p v-if="message">{{ message }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore';

const password = ref('');
const passwordConfirm = ref('');
const message = ref('');
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const handleResetPassword = async () => {
  if (password.value !== passwordConfirm.value) {
    message.value = 'Passwords do not match!';
    return;
  }
  try {
    await authStore.resetPassword({
      token: route.params.token,
      password: password.value,
      passwordConfirm: passwordConfirm.value,
    });
    message.value = 'Password has been reset successfully. Redirecting to login...';
    setTimeout(() => router.push('/login'), 3000);
  } catch (error) {
    console.error('Reset password failed:', error);
    message.value = 'Failed to reset password.';
  }
};
</script>

<style scoped>
.reset-password-container {
  max-width: 400px;
  margin: 50px auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 5px;
}
/* Add other styles as needed */
</style>
