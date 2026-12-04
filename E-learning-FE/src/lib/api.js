import axios from 'axios';

export const TOKEN_KEY = 'elearn_token';

// Vite proxies /api and /uploads to the backend (see vite.config.js).
// Set VITE_API_URL when the API lives on another origin, e.g. in production.
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 20000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Lets AuthContext react to an expired / invalid session from any request.
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
    onUnauthorized = fn;
};

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const url = error.config?.url || '';
        const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register');
        if (status === 401 && !isAuthCall && onUnauthorized) onUnauthorized();
        return Promise.reject(error);
    }
);

export const fileUrl = (path) => {
    if (!path) return null;
    if (/^https?:\/\//.test(path)) return path;
    const base = import.meta.env.VITE_FILES_URL || '';
    return `${base}${path}`;
};

export default api;
