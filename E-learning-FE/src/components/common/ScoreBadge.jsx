import { cn } from '@/lib/utils';

export const percentOf = (score, total) => (total ? Math.round((score / total) * 100) : 0);

export default function ScoreBadge({ score, total, className }) {
    const pct = percentOf(score, total);
    const tone =
        pct >= 75
            ? 'text-emerald-700 dark:text-emerald-400'
            : pct >= 40
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-red-700 dark:text-red-400';
    return (
        <span className={cn('font-medium tabular-nums', tone, className)}>
            {score}/{total} <span className="text-muted-foreground">({pct}%)</span>
        </span>
    );
}
