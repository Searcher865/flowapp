<template>
  <header class="app-header">
    <div class="header-left">
      <button @click="uiStore.toggleSidebar" class="sidebar-toggle-btn">
        ☰
      </button>
      <div class="logo">FlowApp</div>
      <div class="zoom-display">Zoom: {{ uiStore.currentZoom.toFixed(2) }}</div>
      <button @click="uiStore.toggleZoomLock" class="lock-btn">
        {{ uiStore.isZoomLocked ? '🔒' : '🔓' }}
      </button>
    </div>
    <nav class="navigation">
      <template v-if="!uiStore.isGoToModeActive">
        <template v-if="authStore.isAuthenticated">
          <button @click="uiStore.openScriptsModal">Скрипты</button>
          <button @click="uiStore.openDataModal">Данные</button>
          <button @click="uiStore.openTestCasesModal">Тест кейсы</button>
          <button @click="uiStore.openEnvironmentsModal">Переменные</button>
          <button v-if="uiStore.selectedEdgeId" @click="uiStore.openRelatedTestCasesForEdge()">tc</button>
          <button @click="uiStore.openStructureModal">Структура</button>
        </template>
      </template>
      <template v-else>
        <div class="go-to-mode">
          <button @click="uiStore.goToPreviousElement" :disabled="uiStore.currentGoToIndex === 0">
            &lt;
          </button>
          <span>{{ uiStore.currentGoToIndex + 1 }} of {{ uiStore.goToElements.length }}</span>
          <button @click="uiStore.goToNextElement" :disabled="uiStore.currentGoToIndex === uiStore.goToElements.length - 1">
            &gt;
          </button>
          <button @click="uiStore.exitGoToMode" class="close-btn">
            &times;
          </button>
        </div>
      </template>
    </nav>
    <div class="header-right">
      <template v-if="authStore.isAuthenticated">
        <UserMenu />
      </template>
      <template v-else>
        <router-link to="/login">Login</router-link>
        <router-link to="/register">Register</router-link>
      </template>
    </div>
  </header>
</template>

<script setup>
import { useUiStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import UserMenu from '../common/UserMenu.vue';

const uiStore = useUiStore();
const authStore = useAuthStore();
</script>

<style scoped>
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
  height: 60px;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}

.logo {
  font-weight: bold;
  font-size: 1.5rem;
}

.sidebar-toggle-btn {
  font-size: 1.5rem;
  background: none;
  border: none;
  cursor: pointer;
  padding: 5px;
}

.navigation {
  display: flex;
  gap: 10px;
}

.navigation button {
  padding: 8px 16px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  background-color: #fff;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.go-to-mode {
  display: flex;
  align-items: center;
  gap: 10px;
}

.go-to-mode button {
  padding: 5px 10px;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
}

.lock-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
}
</style>
