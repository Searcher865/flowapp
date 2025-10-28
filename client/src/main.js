import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useAuthStore } from './stores/authStore';

// Подключаем глобальные стили
import './assets/main.css';

// Стили Vue Flow
import '@vue-flow/core/dist/style.css';
import '@vue-flow/core/dist/theme-default.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);

// Try to refresh the token on startup
const authStore = useAuthStore();
authStore.refreshToken().finally(() => {
  app.use(router);
  app.mount('#app');
});
