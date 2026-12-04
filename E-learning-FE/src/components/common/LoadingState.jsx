import { Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export function FullPageLoader({ label = 'Loading…' }) {
    return (
        <div className="flex min-h-svh items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            <span>{label}</span>
        </div>
    );
}

export function CardGridSkeleton({ count = 6 }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="space-y-3 rounded-xl border p-4">
                    <Skeleton className="aspect-video w-full" />
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-8 w-24" />
                </div>
            ))}
        </div>
    );
}

export function TableSkeleton({ rows = 5 }) {
    return (
        <div className="space-y-2 rounded-xl border p-4">
            <Skeleton className="h-6 w-full" />
            {Array.from({ length: rows }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
            ))}
        </div>
    );
}

export function StatsSkeleton({ count = 4 }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: count }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
        </div>
    );
}
