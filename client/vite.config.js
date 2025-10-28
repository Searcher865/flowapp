import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    // Убирает предупреждение из консоли Vue
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true',
  },
  plugins: [vue()],
  server: {
    port: 3001, // Указываем порт для фронтенда
  },
});
