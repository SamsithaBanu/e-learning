import api from '@/lib/api';

export const login = (payload) => api.post('/auth/login', payload).then((r) => r.data.data);
export const register = (payload) => api.post('/auth/register', payload).then((r) => r.data.data);
export const getMe = () => api.get('/auth/me').then((r) => r.data.data.user);
