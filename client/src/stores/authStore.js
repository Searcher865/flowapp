import { defineStore } from 'pinia';
import axiosInstance from '../services/axios';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: null, // Access token is now stored in memory
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
  },
  actions: {
    async login(credentials) {
      const response = await axiosInstance.post('/auth/login', credentials);
      const { token, data } = response.data;
      this.token = token;
      this.user = data.user;
    },
    async logout() {
      await axiosInstance.get('/auth/logout');
      this.user = null;
      this.token = null;
    },
    async forgotPassword(email) {
      await axiosInstance.post('/auth/forgotPassword', { email });
    },
    async resetPassword({ token, password, passwordConfirm }) {
      const response = await axiosInstance.patch(`/auth/resetPassword/${token}`, { password, passwordConfirm });
      const { token: newToken } = response.data;
      this.token = newToken;
      // You might want to fetch user data here as well
    },
    setToken(token) {
      this.token = token;
    },
    async refreshToken() {
      try {
        const response = await axiosInstance.get('/auth/refresh-token');
        const { token, data } = response.data;
        this.token = token;
        this.user = data.user;
      } catch (error) {
        this.logout();
      }
    },
    async changePassword(oldPassword, newPassword) {
      try {
        await axiosInstance.patch('/auth/changePassword', { oldPassword, newPassword });
        this.logout(); // Log out the user after successful password change
      } catch (error) {
        throw new Error(error.response.data.message || 'Failed to change password');
      }
    },
  },
});
