import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import useAsync from '@/hooks/useAsync';
import { getMyCourses } from '@/services/courseService';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { CardGridSkeleton } from '@/components/common/LoadingState';
import CourseCard from '@/components/courses/CourseCard';
import { formatDate } from '@/lib/format';

export default function MyCoursesPage() {
    const { data: courses, loading, error, reload } = useAsync(getMyCourses, []);

    return (
        <>
            <PageHeader title="My courses" description="Courses you are enrolled in and your progress." />

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !courses && <CardGridSkeleton count={3} />}

            {courses && courses.length === 0 && (
                <EmptyState
                    icon={BookOpen}
                    title="No enrolled courses"
                    description="Enroll in a course to see it here."
                    action={
                        <Button asChild>
                            <Link to="/courses">Browse courses</Link>
                        </Button>
                    }
                />
            )}

            {courses && courses.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {courses.map((c) => (
                        <CourseCard
                            key={c.enrollmentId}
                            course={c.course}
                            progress={c}
                            to={c.course.isActive ? `/courses/${c.course._id}` : undefined}
                            footer={
                                <p className="text-xs text-muted-foreground">
                                    Enrolled {formatDate(c.enrolledAt)}
                                    {!c.course.isActive && ' · This course is currently unavailable'}
                                </p>
                            }
                        />
                    ))}
                </div>
            )}
        </>
    );
}
