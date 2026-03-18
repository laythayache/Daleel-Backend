import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('daleel_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginRequest = err.config?.url?.includes('/auth/login');
    if (err.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem('daleel_token');
      window.location.href = '/dashboard/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const login = (email: string, password: string) =>
  api.post('/admin/auth/login', { email, password });

export const getMe = () => api.get('/admin/auth/me');

// Items
export const getItems = (params?: Record<string, unknown>) =>
  api.get('/admin/items', { params });

export const getItem = (id: number) =>
  api.get(`/admin/items/${id}`);

export const createItem = (data: Record<string, unknown>) =>
  api.post('/admin/items', data);

export const updateItem = (id: number, data: Record<string, unknown>) =>
  api.put(`/admin/items/${id}`, data);

export const deleteItem = (id: number) =>
  api.delete(`/admin/items/${id}`);

export const updateItemStatus = (id: number, status: string) =>
  api.patch(`/admin/items/${id}/status`, { status });

export const bulkUpdateStatus = (ids: number[], status: string) =>
  api.post('/admin/items/bulk-status', { ids, status });

// Channels
export const getChannels = () => api.get('/admin/channels');

export const createChannel = (data: { telegramId: string; name: string }) =>
  api.post('/admin/channels', data);

export const updateChannel = (id: number, data: Record<string, unknown>) =>
  api.put(`/admin/channels/${id}`, data);

export const deleteChannel = (id: number) =>
  api.delete(`/admin/channels/${id}`);

export const syncChannel = (id: number) =>
  api.post(`/admin/channels/${id}/sync`);

// Sync Jobs
export const getSyncJobs = (params?: Record<string, unknown>) =>
  api.get('/admin/sync-jobs', { params });

// Overview
export const getOverview = () => api.get('/admin/overview');

// Analytics
export const getItemsOverTime = (days?: number) =>
  api.get('/admin/analytics/items-over-time', { params: { days } });

export const getByCategory = () =>
  api.get('/admin/analytics/by-category');

export const getBySource = () =>
  api.get('/admin/analytics/by-source');

export const getSyncHistory = (days?: number) =>
  api.get('/admin/analytics/sync-history', { params: { days } });
