import { Card, CardContent } from '@/components/ui/card';

export default function StatCard({ label, value, icon: Icon, hint }) {
    return (
        <Card>
            <CardContent className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
                    {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
                </div>
                {Icon && (
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="size-5" />
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
