import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { homePathFor, useAuth } from '@/context/AuthContext';
import { FullPageLoader } from '@/components/common/LoadingState';

/** Requires login; if `roles` is given, also requires one of those roles. */
export function ProtectedRoute({ roles }) {
    const { user, initializing } = useAuth();
    const location = useLocation();

    if (initializing) return <FullPageLoader />;
    if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
    if (roles && !roles.includes(user.role)) return <Navigate to="/forbidden" replace />;
    return <Outlet />;
}

/** For login / register: logged-in users are sent to their home page. */
export function GuestRoute() {
    const { user, initializing } = useAuth();
    if (initializing) return <FullPageLoader />;
    if (user) return <Navigate to={homePathFor(user)} replace />;
    return <Outlet />;
}
