import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { TOKEN_KEY, setUnauthorizedHandler } from '@/lib/api';
import * as authService from '@/services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [initializing, setInitializing] = useState(true);

    const saveSession = useCallback(({ user: u, token }) => {
        localStorage.setItem(TOKEN_KEY, token);
        setUser(u);
        return u;
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
    }, []);

    // Any 401 from the API (expired / invalid token) ends the session.
    useEffect(() => {
        setUnauthorizedHandler(() => {
            if (localStorage.getItem(TOKEN_KEY)) {
                toast.error('Your session has expired. Please log in again.');
            }
            logout();
        });
        return () => setUnauthorizedHandler(null);
    }, [logout]);

    // Restore the session on page load.
    useEffect(() => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) {
            setInitializing(false);
            return;
        }
        authService
            .getMe()
            .then(setUser)
            .catch(() => localStorage.removeItem(TOKEN_KEY))
            .finally(() => setInitializing(false));
    }, []);

    const login = useCallback(
        async (credentials) => saveSession(await authService.login(credentials)),
        [saveSession]
    );
    const register = useCallback(
        async (payload) => saveSession(await authService.register(payload)),
        [saveSession]
    );

    const value = useMemo(
        () => ({ user, initializing, isAuthenticated: Boolean(user), login, register, logout }),
        [user, initializing, login, register, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
}

export const homePathFor = (user) => (user?.role === 'admin' ? '/admin' : '/dashboard');
