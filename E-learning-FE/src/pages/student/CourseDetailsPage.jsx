import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CheckCircle2, ClipboardList, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import useAsync from '@/hooks/useAsync';
import { enroll, getCourse, getMyCourses } from '@/services/courseService';
import { listAvailableTests } from '@/services/testService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import CourseThumbnail from '@/components/common/CourseThumbnail';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import StatusBadge from '@/components/common/StatusBadge';
import ScoreBadge from '@/components/common/ScoreBadge';
import { formatDate, plural } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';

async function loadCourse(id) {
    const course = await getCourse(id);
    if (!course.isEnrolled) return { course, enrollment: null, tests: [] };
    const [myCourses, tests] = await Promise.all([getMyCourses(), listAvailableTests()]);
    return {
        course,
        enrollment: myCourses.find((c) => c.course._id === id) ?? null,
        tests: tests.filter((t) => t.course._id === id),
    };
}

export default function CourseDetailsPage() {
    const { id } = useParams();
    const { data, loading, error, reload } = useAsync(() => loadCourse(id), [id]);
    const [enrolling, setEnrolling] = useState(false);

    const handleEnroll = async () => {
        setEnrolling(true);
        try {
            await enroll(id);
            toast.success('You are now enrolled!');
            await reload({ silent: true });
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setEnrolling(false);
        }
    };

    return (
        <>
            <Button variant="ghost" asChild className="mb-4 -ml-2">
                <Link to="/courses">
                    <ArrowLeft /> Back to courses
                </Link>
            </Button>

            {error && <ErrorState message={error} onRetry={reload} />}

            {loading && !data && (
                <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                    <Skeleton className="aspect-video w-full rounded-xl" />
                    <Skeleton className="h-48 w-full rounded-xl" />
                </div>
            )}

            {data && (
                <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                    <div className="space-y-6">
                        <CourseThumbnail
                            src={data.course.thumbnail}
                            alt={data.course.title}
                            className="aspect-video w-full rounded-xl"
                        />
                        <div>
                            <h1 className="text-2xl font-semibold tracking-tight">{data.course.title}</h1>
                            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                                <CalendarDays className="size-4" /> Published {formatDate(data.course.createdAt)}
                            </p>
                            <p className="mt-4 whitespace-pre-line leading-relaxed">{data.course.description}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>{data.course.isEnrolled ? 'Your progress' : 'Join this course'}</CardTitle>
                                <CardDescription>
                                    {data.course.isEnrolled
                                        ? 'Progress is based on the tests you have completed.'
                                        : 'Enroll to access this course and its tests.'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {data.course.isEnrolled ? (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                            <CheckCircle2 className="size-4" /> Enrolled
                                            {data.enrollment && (
                                                <span className="font-normal text-muted-foreground">
                                                    on {formatDate(data.enrollment.enrolledAt)}
                                                </span>
                                            )}
                                        </div>
                                        {data.enrollment && (
                                            <>
                                                <Progress value={data.enrollment.progressPercent} />
                                                <p className="text-sm text-muted-foreground">
                                                    {data.enrollment.completedTests} of {data.enrollment.totalTests} tests completed (
                                                    {data.enrollment.progressPercent}%)
                                                </p>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <Button className="w-full" onClick={handleEnroll} disabled={enrolling}>
                                        {enrolling && <Loader2 className="animate-spin" />}
                                        Enroll now
                                    </Button>
                                )}
                            </CardContent>
                        </Card>

                        {data.course.isEnrolled && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Course tests</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {data.tests.length === 0 ? (
                                        <EmptyState icon={ClipboardList} title="No tests yet" description="Tests will appear here when published." />
                                    ) : (
                                        <ul className="space-y-3">
                                            {data.tests.map((t) => (
                                                <li key={t._id} className="rounded-lg border p-3">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <p className="font-medium">{t.title}</p>
                                                        <StatusBadge status={t.status} />
                                                    </div>
                                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                                        <Clock className="size-3" /> {t.durationMinutes} min · {plural(t.questionCount, 'question')}
                                                    </p>
                                                    <div className="mt-2">
                                                        {t.status === 'submitted' || t.status === 'expired' ? (
                                                            <ScoreBadge score={t.score} total={t.total} className="text-sm" />
                                                        ) : (
                                                            <Button size="sm" asChild>
                                                                <Link to={`/tests/${t._id}/take`}>
                                                                    {t.status === 'in_progress' ? 'Resume test' : 'Start test'}
                                                                </Link>
                                                            </Button>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
