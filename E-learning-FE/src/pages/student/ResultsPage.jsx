import { History } from 'lucide-react';
import { Link } from 'react-router-dom';
import useAsync from '@/hooks/useAsync';
import { listMyResults } from '@/services/testService';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import StatusBadge from '@/components/common/StatusBadge';
import ScoreBadge from '@/components/common/ScoreBadge';
import StatCard from '@/components/common/StatCard';
import { TableSkeleton } from '@/components/common/LoadingState';
import { formatDateTime } from '@/lib/format';

export default function ResultsPage() {
    const { data: results, loading, error, reload } = useAsync(listMyResults, []);

    const average =
        results && results.length
            ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length)
            : 0;
    const best = results && results.length ? Math.max(...results.map((r) => r.percentage)) : 0;

    return (
        <>
            <PageHeader title="Test history" description="Your previous test attempts and scores." />

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !results && <TableSkeleton />}

            {results && results.length === 0 && (
                <EmptyState
                    icon={History}
                    title="No results yet"
                    description="Your scores will appear here after you submit a test."
                    action={
                        <Button asChild>
                            <Link to="/tests">Go to tests</Link>
                        </Button>
                    }
                />
            )}

            {results && results.length > 0 && (
                <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <StatCard label="Tests taken" value={results.length} />
                        <StatCard label="Average score" value={`${average}%`} />
                        <StatCard label="Best score" value={`${best}%`} />
                    </div>

                    <Card className="py-0">
                        <CardContent className="overflow-x-auto px-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-4">Test</TableHead>
                                        <TableHead>Course</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Score</TableHead>
                                        <TableHead className="pr-4">Submitted</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {results.map((r) => (
                                        <TableRow key={r.testId}>
                                            <TableCell className="pl-4 font-medium">{r.title}</TableCell>
                                            <TableCell className="text-muted-foreground">{r.course ?? '—'}</TableCell>
                                            <TableCell>
                                                <StatusBadge status={r.status} />
                                            </TableCell>
                                            <TableCell>
                                                <ScoreBadge score={r.score} total={r.total} />
                                            </TableCell>
                                            <TableCell className="pr-4 text-muted-foreground">{formatDateTime(r.submittedAt)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
}
