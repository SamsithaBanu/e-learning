import { describe, expect, it, vi } from 'vitest';
import { Route } from 'react-router-dom';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';
import { renderWithProviders, LocationDisplay } from '@/test/utils';
import * as authService from '@/services/authService';
import { TOKEN_KEY } from '@/lib/api';

vi.mock('@/services/authService');

const renderLogin = () =>
    renderWithProviders(<LoginPage />, {
        route: '/login',
        path: '/login',
        routes: [
            <Route key="a" path="/admin" element={<LocationDisplay />} />,
            <Route key="s" path="/dashboard" element={<LocationDisplay />} />,
        ],
    });

describe('LoginPage', () => {
    it('shows validation errors and does not call the API for empty input', async () => {
        renderLogin();
        await userEvent.click(screen.getByRole('button', { name: /log in/i }));

        expect(screen.getByText('Email is required')).toBeInTheDocument();
        expect(screen.getByText('Password is required')).toBeInTheDocument();
        expect(authService.login).not.toHaveBeenCalled();
    });

    it('shows the API error message when credentials are wrong', async () => {
        authService.login.mockRejectedValue({
            response: { status: 401, data: { message: 'Invalid email or password' } },
        });
        renderLogin();

        await userEvent.type(screen.getByLabelText(/email/i), 'jane@test.com');
        await userEvent.type(screen.getByLabelText(/^password/i), 'wrongpass');
        await userEvent.click(screen.getByRole('button', { name: /log in/i }));

        expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
        expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    });

    it('stores the JWT and sends a student to /dashboard', async () => {
        authService.login.mockResolvedValue({
            token: 'jwt-student',
            user: { _id: '1', name: 'Jane', email: 'jane@test.com', role: 'student' },
        });
        renderLogin();

        await userEvent.type(screen.getByLabelText(/email/i), 'jane@test.com');
        await userEvent.type(screen.getByLabelText(/^password/i), 'password123');
        await userEvent.click(screen.getByRole('button', { name: /log in/i }));

        expect(await screen.findByTestId('location')).toHaveTextContent('/dashboard');
        expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-student');
        expect(authService.login).toHaveBeenCalledWith({ email: 'jane@test.com', password: 'password123' });
    });

    it('sends an admin to /admin', async () => {
        authService.login.mockResolvedValue({
            token: 'jwt-admin',
            user: { _id: '2', name: 'Boss', email: 'boss@test.com', role: 'admin' },
        });
        renderLogin();

        await userEvent.type(screen.getByLabelText(/email/i), 'boss@test.com');
        await userEvent.type(screen.getByLabelText(/^password/i), 'adminpass123');
        await userEvent.click(screen.getByRole('button', { name: /log in/i }));

        expect(await screen.findByTestId('location')).toHaveTextContent('/admin');
    });
});
