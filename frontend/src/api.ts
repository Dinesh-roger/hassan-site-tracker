import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const path = window.location.pathname;
    if (err.response?.status === 401 && path !== '/login' && path !== '/register') {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export const errMsg = (e: any): string => e?.response?.data?.message || 'Something went wrong. Is the backend running?';
export default api;
