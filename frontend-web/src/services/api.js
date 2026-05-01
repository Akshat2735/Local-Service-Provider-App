import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartlocal_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('smartlocal_token');
      localStorage.removeItem('smartlocal_user');
      window.dispatchEvent(new CustomEvent('smartlocal:auth-expired'));
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  ensureAdmin: () => api.get('/auth/ensure-admin'),
};

export const providersApi = {
  getAll: () => api.get('/providers'),
  getNearby: (lat, lng, maxDistance = 15) =>
    api.get('/providers/nearby', {
      params: { lat, lng, maxDistance },
    }),
  getSlots: (providerId, date) =>
    api.get(`/providers/${providerId}/slots`, {
      params: { date },
    }),
  rate: (providerId, payload) => api.post(`/providers/${providerId}/rate`, payload),
};

export const bookingsApi = {
  create: (payload) => api.post('/bookings', payload),
  getUserHistory: () => api.get('/bookings/user'),
  cancel: (bookingId) => api.patch(`/bookings/${bookingId}/cancel`),
  complete: (bookingId) => api.patch(`/bookings/${bookingId}/complete`),
  getInvoice: (bookingId) => api.get(`/bookings/${bookingId}/invoice`),
};

export const adminApi = {
  getUsers: () => api.get('/admin/users'),
  getProviders: () => api.get('/admin/providers'),
  getBookings: () => api.get('/admin/bookings'),
};

export default api;
