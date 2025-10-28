<template>
  <div class="forgot-password-container">
    <h2>Forgot Password</h2>
    <form @submit.prevent="handleForgotPassword">
      <div class="form-group">
        <label for="email">Email</label>
        <input type="email" id="email" v-model="email" required>
      </div>
      <button type="submit">Send Reset Link</button>
    </form>
    <p v-if="message">{{ message }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../stores/authStore';

const email = ref('');
const message = ref('');
const authStore = useAuthStore();

const handleForgotPassword = async () => {
  try {
    await authStore.forgotPassword(email.value);
    message.value = 'Password reset link has been sent to your email.';
  } catch (error) {
    console.error('Forgot password failed:', error);
    message.value = 'Failed to send password reset link.';
  }
};
</script>

<style scoped>
.forgot-password-container {
  max-width: 400px;
  margin: 50px auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 5px;
}
/* Add other styles as needed */
</style>
