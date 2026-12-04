import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { homePathFor, useAuth } from '@/context/AuthContext';

export default function ForbiddenPage() {
    const { user } = useAuth();
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
            <ShieldAlert className="size-12 text-destructive" />
            <h1 className="text-2xl font-semibold">Access denied</h1>
            <p className="max-w-sm text-muted-foreground">
                Your account ({user?.role ?? 'guest'}) does not have permission to view this page.
            </p>
            <Button asChild>
                <Link to={user ? homePathFor(user) : '/login'}>Go to my home page</Link>
            </Button>
        </div>
    );
}
