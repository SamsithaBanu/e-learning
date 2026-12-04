import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STYLES = {
    active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    inactive: 'bg-muted text-muted-foreground',
    submitted: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    in_progress: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    expired: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    not_started: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
};

const LABELS = {
    active: 'Active',
    inactive: 'Inactive',
    submitted: 'Completed',
    in_progress: 'In progress',
    expired: 'Time expired',
    not_started: 'Not started',
};

export default function StatusBadge({ status, className }) {
    return (
        <Badge variant="secondary" className={cn(STYLES[status], className)}>
            {LABELS[status] ?? status}
        </Badge>
    );
}
