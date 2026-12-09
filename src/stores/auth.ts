import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { User } from '@/types';
import { useApi } from '@/services';
import type { ProfileInput, RegisterInput } from '@/services/api/auth';

export const useAuthStore = defineStore('auth', () => {
  const api = useApi();
  const user = ref<User | null>(null);
  const ready = ref(false);

  const isLoggedIn = computed(() => user.value !== null);
  const isAdmin = computed(() => user.value?.role === 'admin');

  async function init(): Promise<void> {
    user.value = await api.auth.me();
    ready.value = true;
  }

  async function login(email: string, password: string): Promise<User> {
    user.value = await api.auth.login(email, password);
    return user.value;
  }

  async function register(input: RegisterInput): Promise<User> {
    user.value = await api.auth.register(input);
    return user.value;
  }

  async function logout(): Promise<void> {
    await api.auth.logout();
    user.value = null;
  }

  async function updateProfile(input: ProfileInput): Promise<void> {
    user.value = await api.auth.updateProfile(input);
  }

  return { user, ready, isLoggedIn, isAdmin, init, login, register, logout, updateProfile };
});
