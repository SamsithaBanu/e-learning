import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { AuthProvider } from '@/context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { LocationDisplay } from '@/test/utils';
import * as authService from '@/services/authService';
import { TOKEN_KEY } from '@/lib/api';

vi.mock('@/services/authService');

function renderAt(path) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <Routes>
                    <Route element={<ProtectedRoute roles={['admin']} />}>
                        <Route path="/admin" element={<p>Admin area</p>} />
                    </Route>
                    <Route element={<ProtectedRoute roles={['student']} />}>
                        <Route path="/dashboard" element={<p>Student area</p>} />
                    </Route>
                    <Route path="*" element={<LocationDisplay />} />
                </Routes>
            </AuthProvider>
        </MemoryRouter>
    );
}

const loginAs = (role) => {
    localStorage.setItem(TOKEN_KEY, 'token');
    authService.getMe.mockResolvedValue({ _id: '1', name: 'User', email: 'u@test.com', role });
};

describe('ProtectedRoute', () => {
    it('redirects a guest to /login', async () => {
        renderAt('/admin');
        expect(await screen.findByTestId('location')).toHaveTextContent('/login');
    });

    it('lets an admin into the admin area', async () => {
        loginAs('admin');
        renderAt('/admin');
        expect(await screen.findByText('Admin area')).toBeInTheDocument();
    });

    it('sends a student who opens an admin page to /forbidden', async () => {
        loginAs('student');
        renderAt('/admin');
        expect(await screen.findByTestId('location')).toHaveTextContent('/forbidden');
    });

    it('sends an admin who opens a student page to /forbidden', async () => {
        loginAs('admin');
        renderAt('/dashboard');
        expect(await screen.findByTestId('location')).toHaveTextContent('/forbidden');
    });

    it('treats an invalid stored token as logged out', async () => {
        localStorage.setItem(TOKEN_KEY, 'expired');
        authService.getMe.mockRejectedValue({ response: { status: 401 } });
        renderAt('/dashboard');
        expect(await screen.findByTestId('location')).toHaveTextContent('/login');
        expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    });
});
