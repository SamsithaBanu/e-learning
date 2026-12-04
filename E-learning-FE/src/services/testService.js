import api from '@/lib/api';

// Student
export const listAvailableTests = () => api.get('/tests').then((r) => r.data.data.tests);
export const startTest = (id) => api.post(`/tests/${id}/start`).then((r) => r.data.data);
export const submitTest = (id, answers) =>
    api.post(`/tests/${id}/submit`, { answers }).then((r) => r.data.data.result);
export const listMyResults = () => api.get('/me/results').then((r) => r.data.data.results);

// Admin
export const adminListTests = (courseId) =>
    api.get('/admin/tests', { params: courseId ? { course: courseId } : {} }).then((r) => r.data.data.tests);
export const adminGetTest = (id) => api.get(`/admin/tests/${id}`).then((r) => r.data.data.test);
export const adminCreateTest = (payload) => api.post('/admin/tests', payload).then((r) => r.data.data.test);
export const adminUpdateTest = (id, payload) =>
    api.put(`/admin/tests/${id}`, payload).then((r) => r.data.data.test);
export const adminSetTestStatus = (id, isActive) =>
    api.patch(`/admin/tests/${id}/status`, { isActive }).then((r) => r.data.data.test);
export const adminDeleteTest = (id) => api.delete(`/admin/tests/${id}`);
export const adminAddQuestion = (id, payload) =>
    api.post(`/admin/tests/${id}/questions`, payload).then((r) => r.data.data.test);
export const adminUpdateQuestion = (id, questionId, payload) =>
    api.put(`/admin/tests/${id}/questions/${questionId}`, payload).then((r) => r.data.data.test);
export const adminDeleteQuestion = (id, questionId) =>
    api.delete(`/admin/tests/${id}/questions/${questionId}`).then((r) => r.data.data.test);
