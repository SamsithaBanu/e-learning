import { Link } from 'react-router-dom';
import { BookOpen, ClipboardCheck, ClipboardList, Plus, Users } from 'lucide-react';
import useAsync from '@/hooks/useAsync';
import { getAdminDashboard } from '@/services/adminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import ScoreBadge from '@/components/common/ScoreBadge';
import StatusBadge from '@/components/common/StatusBadge';
import { StatsSkeleton, TableSkeleton } from '@/components/common/LoadingState';
import { formatDateTime, initials } from '@/lib/format';

function Person({ student }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <Avatar className="size-8">
                <AvatarFallback className="text-xs">{initials(student.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
                <p className="truncate text-sm font-medium">{student.name}</p>
                <p className="truncate text-xs text-muted-foreground">{student.email}</p>
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    const { data, loading, error, reload } = useAsync(getAdminDashboard, []);

    return (
        <>
            <PageHeader
                title="Admin dashboard"
                description="An overview of your learning platform."
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link to="/admin/tests">
                                <ClipboardList /> Manage tests
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link to="/admin/courses?new=1">
                                <Plus /> New course
                            </Link>
                        </Button>
                    </>
                }
            />

            {error && <ErrorState message={error} onRetry={reload} />}

            {loading && !data && (
                <div className="space-y-6">
                    <StatsSkeleton />
                    <div className="grid gap-6 lg:grid-cols-2">
                        <TableSkeleton />
                        <TableSkeleton />
                    </div>
                </div>
            )}

            {data && (
                <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <StatCard label="Total students" value={data.stats.totalStudents} icon={Users} />
                        <StatCard label="Total courses" value={data.stats.totalCourses} icon={BookOpen} />
                        <StatCard label="Total tests" value={data.stats.totalTests} icon={ClipboardList} />
                        <StatCard label="Test attempts" value={data.stats.totalAttempts} icon={ClipboardCheck} hint="Submitted or timed out" />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent enrollments</CardTitle>
                                <CardDescription>Latest students who joined a course</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {data.recentEnrollments.length === 0 ? (
                                    <EmptyState icon={Users} title="No enrollments yet" />
                                ) : (
                                    <ul className="divide-y">
                                        {data.recentEnrollments.map((e) => (
                                            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                                                <Person student={e.student} />
                                                <div className="text-right">
                                                    <Link
                                                        to={`/admin/courses/${e.course.id}/students`}
                                                        className="text-sm font-medium hover:underline"
                                                    >
                                                        {e.course.title}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground">{formatDateTime(e.enrolledAt)}</p>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Recent test submissions</CardTitle>
                                <CardDescription>Latest completed test attempts</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {data.recentSubmissions.length === 0 ? (
                                    <EmptyState icon={ClipboardCheck} title="No submissions yet" />
                                ) : (
                                    <ul className="divide-y">
                                        {data.recentSubmissions.map((s) => (
                                            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                                                <Person student={s.student} />
                                                <div className="text-right">
                                                    <p className="text-sm font-medium">{s.test.title}</p>
                                                    <div className="flex items-center justify-end gap-2 text-xs">
                                                        {s.status === 'expired' && <StatusBadge status="expired" />}
                                                        <ScoreBadge score={s.score} total={s.total} />
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">{formatDateTime(s.submittedAt)}</p>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}
        </>
    );
}
