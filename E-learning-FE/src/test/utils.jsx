import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { TooltipProvider } from '@/components/ui/tooltip';

/** Shows the current path so tests can assert on redirects. */
export function LocationDisplay() {
    const location = useLocation();
    return <div data-testid="location">{location.pathname}</div>;
}

/**
 * Renders `ui` inside the real AuthProvider + a MemoryRouter.
 * `routes` lets a test add extra pages (e.g. redirect targets).
 */
export function renderWithProviders(ui, { route = '/', path = '/', routes = null } = {}) {
    return render(
        <MemoryRouter initialEntries={[route]}>
            <AuthProvider>
                <TooltipProvider>
                    <Routes>
                        <Route path={path} element={ui} />
                        {routes}
                        <Route path="*" element={<LocationDisplay />} />
                    </Routes>
                </TooltipProvider>
            </AuthProvider>
        </MemoryRouter>
    );
}
