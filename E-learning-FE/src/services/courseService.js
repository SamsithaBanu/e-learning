import api from '@/lib/api';

const toFormData = ({ title, description, isActive }, file) => {
    const fd = new FormData();
    fd.append('title', title.trim());
    fd.append('description', description.trim());
    fd.append('isActive', String(Boolean(isActive)));
    if (file) fd.append('thumbnail', file);
    return fd;
};

// Student
export const listActiveCourses = () => api.get('/courses').then((r) => r.data.data.courses);
export const getCourse = (id) => api.get(`/courses/${id}`).then((r) => r.data.data.course);
export const enroll = (id) => api.post(`/courses/${id}/enroll`).then((r) => r.data.data.enrollment);
export const getMyCourses = () => api.get('/me/courses').then((r) => r.data.data.courses);
export const getStudentDashboard = () => api.get('/me/dashboard').then((r) => r.data.data);

// Admin
export const listAllCourses = () => api.get('/courses/admin').then((r) => r.data.data.courses);
export const createCourse = (values, file) =>
    api.post('/courses', toFormData(values, file)).then((r) => r.data.data.course);
export const updateCourse = (id, values, file) =>
    api.put(`/courses/${id}`, toFormData(values, file)).then((r) => r.data.data.course);
export const setCourseStatus = (id, isActive) =>
    api.patch(`/courses/${id}/status`, { isActive }).then((r) => r.data.data.course);
export const deleteCourse = (id) => api.delete(`/courses/${id}`);
export const getCourseStudents = (id) => api.get(`/courses/${id}/students`).then((r) => r.data.data);
