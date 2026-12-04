import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Library, Loader2, Search } from 'lucide-react';
import { toast } from 'sonner';
import useAsync from '@/hooks/useAsync';
import { enroll, listActiveCourses } from '@/services/courseService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { CardGridSkeleton } from '@/components/common/LoadingState';
import CourseCard from '@/components/courses/CourseCard';
import { getErrorMessage } from '@/lib/errors';

export default function CoursesPage() {
    const navigate = useNavigate();
    const { data: courses, setData, loading, error, reload } = useAsync(listActiveCourses, []);
    const [query, setQuery] = useState('');
    const [enrollingId, setEnrollingId] = useState(null);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!courses) return [];
        return q
            ? courses.filter((c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
            : courses;
    }, [courses, query]);

    const handleEnroll = async (course) => {
        setEnrollingId(course._id);
        try {
            await enroll(course._id);
            setData((list) => list.map((c) => (c._id === course._id ? { ...c, isEnrolled: true } : c)));
            toast.success(`Enrolled in "${course.title}"`);
        } catch (err) {
            toast.error(getErrorMessage(err));
            if (err.response?.status === 409) reload({ silent: true });
        } finally {
            setEnrollingId(null);
        }
    };

    return (
        <>
            <PageHeader title="Browse courses" description="Explore available courses and enroll to start learning." />

            <div className="relative mb-6 max-w-sm">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder="Search courses…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                    aria-label="Search courses"
                />
            </div>

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !courses && <CardGridSkeleton />}

            {courses && filtered.length === 0 && (
                <EmptyState
                    icon={Library}
                    title={query ? 'No courses match your search' : 'No courses available yet'}
                    description={query ? 'Try a different keyword.' : 'Check back later for new courses.'}
                />
            )}

            {filtered.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((course) => (
                        <CourseCard
                            key={course._id}
                            course={course}
                            to={`/courses/${course._id}`}
                            enrolled={course.isEnrolled}
                            footer={
                                course.isEnrolled ? (
                                    <Button variant="outline" className="w-full" onClick={() => navigate(`/courses/${course._id}`)}>
                                        Go to course
                                    </Button>
                                ) : (
                                    <Button
                                        className="w-full"
                                        disabled={enrollingId === course._id}
                                        onClick={() => handleEnroll(course)}
                                    >
                                        {enrollingId === course._id && <Loader2 className="animate-spin" />}
                                        Enroll now
                                    </Button>
                                )
                            }
                        />
                    ))}
                </div>
            )}
        </>
    );
}
