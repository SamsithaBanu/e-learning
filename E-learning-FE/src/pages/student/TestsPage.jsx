import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Clock, HelpCircle } from 'lucide-react';
import useAsync from '@/hooks/useAsync';
import { listAvailableTests } from '@/services/testService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import StatusBadge from '@/components/common/StatusBadge';
import ScoreBadge from '@/components/common/ScoreBadge';
import { CardGridSkeleton } from '@/components/common/LoadingState';
import { plural } from '@/lib/format';

const FILTERS = {
    all: () => true,
    pending: (t) => t.status === 'not_started' || t.status === 'in_progress',
    done: (t) => t.status === 'submitted' || t.status === 'expired',
};

export default function TestsPage() {
    const { data: tests, loading, error, reload } = useAsync(listAvailableTests, []);
    const [filter, setFilter] = useState('all');

    const visible = useMemo(() => (tests ?? []).filter(FILTERS[filter]), [tests, filter]);

    return (
        <>
            <PageHeader title="Tests" description="Tests from the courses you are enrolled in." />

            <Tabs value={filter} onValueChange={setFilter} className="mb-6">
                <TabsList>
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="pending">To do</TabsTrigger>
                    <TabsTrigger value="done">Completed</TabsTrigger>
                </TabsList>
            </Tabs>

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !tests && <CardGridSkeleton count={3} />}

            {tests && visible.length === 0 && (
                <EmptyState
                    icon={ClipboardList}
                    title={tests.length === 0 ? 'No tests available' : 'Nothing here'}
                    description={
                        tests.length === 0
                            ? 'Enroll in a course to see its tests. Only active tests are shown.'
                            : 'No tests match this filter.'
                    }
                    action={
                        tests.length === 0 && (
                            <Button asChild>
                                <Link to="/courses">Browse courses</Link>
                            </Button>
                        )
                    }
                />
            )}

            {visible.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {visible.map((t) => {
                        const done = t.status === 'submitted' || t.status === 'expired';
                        return (
                            <Card key={t._id} className="flex flex-col">
                                <CardHeader>
                                    <div className="flex items-start justify-between gap-2">
                                        <CardTitle className="leading-snug">{t.title}</CardTitle>
                                        <StatusBadge status={t.status} className="shrink-0" />
                                    </div>
                                    <CardDescription>{t.course.title}</CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 space-y-1 text-sm text-muted-foreground">
                                    <p className="flex items-center gap-2">
                                        <Clock className="size-4" /> {t.durationMinutes} minutes
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <HelpCircle className="size-4" /> {plural(t.questionCount, 'question')}
                                    </p>
                                    {done && (
                                        <p className="pt-2 text-base">
                                            Score: <ScoreBadge score={t.score} total={t.total} />
                                        </p>
                                    )}
                                </CardContent>
                                <CardFooter>
                                    {done ? (
                                        <Button variant="outline" className="w-full" asChild>
                                            <Link to="/results">View results</Link>
                                        </Button>
                                    ) : (
                                        <Button className="w-full" asChild>
                                            <Link to={`/tests/${t._id}/take`}>
                                                {t.status === 'in_progress' ? 'Resume test' : 'Start test'}
                                            </Link>
                                        </Button>
                                    )}
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}
        </>
    );
}
