import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL });

// Attach the JWT (if present) to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('scheduler_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize error responses so components can read `err.message` safely.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.errors?.[0]?.message ||
      'Something went wrong. Please try again.';
    return Promise.reject({ ...error, message, status: error?.response?.status });
  }
);

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
};

export const availabilityApi = {
  create: (payload) => api.post('/availability', payload),
  list: () => api.get('/availability'),
  remove: (id) => api.delete(`/availability/${id}`),
  generateLink: () => api.post('/availability/generate-link'),
};

export const bookingApi = {
  getPublic: (slug) => api.get(`/booking/${slug}`),
  getSlots: (slug, date) => api.get(`/booking/${slug}/slots`, { params: { date } }),
  book: (slug, payload) => api.post(`/booking/${slug}`, payload),
  mine: () => api.get('/booking/host/mine'),
};

export default api;
