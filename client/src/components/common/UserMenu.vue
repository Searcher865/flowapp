<template>
  <div class="user-menu" @mouseenter="showDropdown = true" @mouseleave="showDropdown = false">
    <span v-if="authStore.user">{{ authStore.user.name }}</span>
    <div v-if="showDropdown" class="dropdown-menu">
      <a @click="openChangePasswordModal">Сменить пароль</a>
      <a @click="handleLogout">Logout</a>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const uiStore = useUiStore();
const router = useRouter();
const showDropdown = ref(false);

const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};

const openChangePasswordModal = () => {
  uiStore.openChangePasswordModal();
};
</script>

<style scoped>
.user-menu {
  position: relative;
  display: inline-block;
  cursor: pointer;
}

.dropdown-menu {
  display: block;
  position: absolute;
  background-color: #f9f9f9;
  min-width: 160px;
  box-shadow: 0px 8px 16px 0px rgba(0,0,0,0.2);
  z-index: 1;
  right: 0;
}

.dropdown-menu a {
  color: black;
  padding: 12px 16px;
  text-decoration: none;
  display: block;
}

.dropdown-menu a:hover {
  background-color: #f1f1f1;
}
</style>
