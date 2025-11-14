import { create } from 'zustand';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AuthResponse, UserProfile } from '../types';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  login: (payload: { identifier: string; password: string; twoFactorCode?: string }) => Promise<void>;
  register: (payload: { username: string; email: string; password: string; fullName?: string }) => Promise<void>;
  logout: () => void;
  refreshAuth: () => Promise<{ accessToken: string; refreshToken: string }>;
  setUser: (user: UserProfile) => void;
}

const getInitialState = <T extends string | null>(key: string): T | null => {
  if (typeof window === 'undefined') return null;
  return (localStorage.getItem(key) as T) || null;
};

export const authStore = create<AuthState>((set, get) => ({
  user: (() => {
    const cached = getInitialState<string>('geledek-user');
    return cached ? (JSON.parse(cached) as UserProfile) : null;
  })(),
  accessToken: getInitialState<string>('geledek-access-token'),
  refreshToken: getInitialState<string>('geledek-refresh-token'),
  loading: false,
  setUser: (user) => {
    set({ user });
    localStorage.setItem('geledek-user', JSON.stringify(user));
  },
  login: async (payload) => {
    set({ loading: true });
    try {
      const { data } = await axios.post<AuthResponse>(`${API_BASE}/auth/login`, payload);
      set({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      localStorage.setItem('geledek-user', JSON.stringify(data.user));
      localStorage.setItem('geledek-access-token', data.accessToken);
      localStorage.setItem('geledek-refresh-token', data.refreshToken);
      toast.success(`Welcome back, ${data.user.username}!`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Login failed');
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  register: async (payload) => {
    set({ loading: true });
    try {
      const { data } = await axios.post<AuthResponse>(`${API_BASE}/auth/register`, payload);
      set({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      localStorage.setItem('geledek-user', JSON.stringify(data.user));
      localStorage.setItem('geledek-access-token', data.accessToken);
      localStorage.setItem('geledek-refresh-token', data.refreshToken);
      toast.success('Account created successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Registration failed');
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  logout: () => {
    const refreshToken = get().refreshToken;
    if (refreshToken) {
      axios.post(`${API_BASE}/auth/logout`, { refreshToken }).catch(() => undefined);
    }
    set({ user: null, accessToken: null, refreshToken: null });
    localStorage.removeItem('geledek-user');
    localStorage.removeItem('geledek-access-token');
    localStorage.removeItem('geledek-refresh-token');
  },
  refreshAuth: async () => {
    const token = get().refreshToken;
    if (!token) {
      throw new Error('Missing refresh token');
    }
    const { data } = await axios.post<AuthResponse>(`${API_BASE}/auth/refresh-token`, { refreshToken: token });
    set({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
    localStorage.setItem('geledek-user', JSON.stringify(data.user));
    localStorage.setItem('geledek-access-token', data.accessToken);
    localStorage.setItem('geledek-refresh-token', data.refreshToken);
    return { accessToken: data.accessToken, refreshToken: data.refreshToken };
  }
}));

export const useAuthStore = authStore;
