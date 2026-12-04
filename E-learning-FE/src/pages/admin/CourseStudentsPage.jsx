import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Users } from 'lucide-react';
import useAsync from '@/hooks/useAsync';
import { getCourseStudents } from '@/services/courseService';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingState';
import { formatDate, initials } from '@/lib/format';

export default function CourseStudentsPage() {
    const { id } = useParams();
    const { data, loading, error, reload } = useAsync(() => getCourseStudents(id), [id]);
    const [query, setQuery] = useState('');

    const students = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = data?.students ?? [];
        return q ? list.filter((s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)) : list;
    }, [data, query]);

    return (
        <>
            <Button variant="ghost" asChild className="mb-4 -ml-2">
                <Link to="/admin/courses">
                    <ArrowLeft /> Back to courses
                </Link>
            </Button>

            <PageHeader
                title={data ? data.course.title : 'Enrolled students'}
                description={data ? `${data.students.length} student(s) enrolled` : 'Loading…'}
            />

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !data && <TableSkeleton />}

            {data && data.students.length === 0 && (
                <EmptyState icon={Users} title="No students enrolled yet" description="Students who enroll will appear here." />
            )}

            {data && data.students.length > 0 && (
                <>
                    <div className="relative mb-4 max-w-xs">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search students…"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="pl-9"
                            aria-label="Search students"
                        />
                    </div>
                    <Card className="py-0">
                        <CardContent className="overflow-x-auto px-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-4">Student</TableHead>
                                        <TableHead>Progress</TableHead>
                                        <TableHead className="pr-4">Enrolled on</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {students.map((s) => (
                                        <TableRow key={s.id}>
                                            <TableCell className="pl-4">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="size-8">
                                                        <AvatarFallback className="text-xs">{initials(s.name)}</AvatarFallback>
                                                    </Avatar>
                                                    <div>
                                                        <p className="font-medium">{s.name}</p>
                                                        <p className="text-xs text-muted-foreground">{s.email}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="min-w-40">
                                                <div className="flex items-center gap-2">
                                                    <Progress value={s.progressPercent} className="w-24" />
                                                    <span className="text-sm tabular-nums">{s.progressPercent}%</span>
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    {s.completedTests}/{s.totalTests} tests
                                                </p>
                                            </TableCell>
                                            <TableCell className="pr-4 text-muted-foreground">{formatDate(s.enrolledAt)}</TableCell>
                                        </TableRow>
                                    ))}
                                    {students.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                                                No students match “{query}”.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </>
            )}
        </>
    );
}
