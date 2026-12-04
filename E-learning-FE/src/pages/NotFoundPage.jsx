import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { homePathFor, useAuth } from '@/context/AuthContext';

export default function NotFoundPage() {
    const { user } = useAuth();
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
            <Compass className="size-12 text-muted-foreground" />
            <h1 className="text-2xl font-semibold">Page not found</h1>
            <p className="text-muted-foreground">The page you are looking for does not exist.</p>
            <Button asChild>
                <Link to={user ? homePathFor(user) : '/login'}>Go home</Link>
            </Button>
        </div>
    );
}
