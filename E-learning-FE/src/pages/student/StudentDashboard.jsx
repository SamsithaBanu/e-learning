import { Link } from 'react-router-dom';
import { Award, BookOpen, ClipboardList, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import useAsync from '@/hooks/useAsync';
import { getStudentDashboard } from '@/services/courseService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardAction } from '@/components/ui/card';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import ScoreBadge from '@/components/common/ScoreBadge';
import CourseCard from '@/components/courses/CourseCard';
import { CardGridSkeleton, StatsSkeleton } from '@/components/common/LoadingState';
import { formatDateTime } from '@/lib/format';

export default function StudentDashboard() {
    const { user } = useAuth();
    const { data, loading, error, reload } = useAsync(getStudentDashboard, []);

    return (
        <>
            <PageHeader
                title={`Hi, ${user.name.split(' ')[0]} 👋`}
                description="Here is an overview of your learning."
                actions={
                    <Button asChild>
                        <Link to="/courses">Browse courses</Link>
                    </Button>
                }
            />

            {error && <ErrorState message={error} onRetry={reload} />}

            {loading && !data && (
                <div className="space-y-6">
                    <StatsSkeleton count={3} />
                    <CardGridSkeleton count={3} />
                </div>
            )}

            {data && (
                <div className="space-y-8">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <StatCard label="Enrolled courses" value={data.stats.enrolledCourses} icon={BookOpen} />
                        <StatCard label="Completed courses" value={data.stats.completedCourses} icon={Award} hint="All tests finished" />
                        <StatCard label="Average progress" value={`${data.stats.averageProgress}%`} icon={TrendingUp} />
                    </div>

                    <section>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-semibold">My learning progress</h2>
                            {data.courses.length > 0 && (
                                <Button variant="link" asChild className="px-0">
                                    <Link to="/my-courses">View all</Link>
                                </Button>
                            )}
                        </div>
                        {data.courses.length === 0 ? (
                            <EmptyState
                                icon={BookOpen}
                                title="You are not enrolled in any course yet"
                                description="Browse the catalogue and enroll to start learning."
                                action={
                                    <Button asChild>
                                        <Link to="/courses">Browse courses</Link>
                                    </Button>
                                }
                            />
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {data.courses.slice(0, 3).map((c) => (
                                    <CourseCard
                                        key={c.enrollmentId}
                                        course={c.course}
                                        to={`/courses/${c.course._id}`}
                                        progress={c}
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    <Card>
                        <CardHeader>
                            <CardTitle>Recent test results</CardTitle>
                            <CardAction>
                                <Button variant="link" asChild className="px-0">
                                    <Link to="/results">All results</Link>
                                </Button>
                            </CardAction>
                        </CardHeader>
                        <CardContent>
                            {data.recentResults.length === 0 ? (
                                <EmptyState
                                    icon={ClipboardList}
                                    title="No test results yet"
                                    description="Tests from your enrolled courses appear on the Tests page."
                                    action={
                                        <Button variant="outline" asChild>
                                            <Link to="/tests">View tests</Link>
                                        </Button>
                                    }
                                />
                            ) : (
                                <ul className="divide-y">
                                    {data.recentResults.map((r) => (
                                        <li key={r.testId} className="flex flex-wrap items-center justify-between gap-2 py-3">
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">{r.title}</p>
                                                <p className="text-xs text-muted-foreground">{formatDateTime(r.submittedAt)}</p>
                                            </div>
                                            <ScoreBadge score={r.score} total={r.total} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
}
