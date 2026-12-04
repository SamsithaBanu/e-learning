import api from '@/lib/api';

export const getAdminDashboard = () => api.get('/admin/dashboard').then((r) => r.data.data);
