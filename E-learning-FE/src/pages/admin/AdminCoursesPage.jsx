import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Library, MoreHorizontal, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import useAsync from '@/hooks/useAsync';
import { deleteCourse, listAllCourses, setCourseStatus } from '@/services/courseService';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import CourseThumbnail from '@/components/common/CourseThumbnail';
import StatusBadge from '@/components/common/StatusBadge';
import { TableSkeleton } from '@/components/common/LoadingState';
import CourseFormDialog from '@/components/courses/CourseFormDialog';
import { formatDate } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';

export default function AdminCoursesPage() {
    const { data: courses, setData, loading, error, reload } = useAsync(listAllCourses, []);
    const [searchParams, setSearchParams] = useSearchParams();
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [togglingId, setTogglingId] = useState(null);

    // "New course" shortcut from the dashboard (?new=1)
    useEffect(() => {
        if (searchParams.get('new')) {
            setEditing(null);
            setFormOpen(true);
            setSearchParams({}, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return (courses ?? []).filter(
            (c) =>
                (statusFilter === 'all' || (statusFilter === 'active') === c.isActive) &&
                (!q || c.title.toLowerCase().includes(q))
        );
    }, [courses, query, statusFilter]);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };
    const openEdit = (course) => {
        setEditing(course);
        setFormOpen(true);
    };

    const onSaved = (saved) =>
        setData((list) => {
            const exists = list.some((c) => c._id === saved._id);
            return exists ? list.map((c) => (c._id === saved._id ? saved : c)) : [saved, ...list];
        });

    const toggleStatus = async (course, isActive) => {
        setTogglingId(course._id);
        try {
            const updated = await setCourseStatus(course._id, isActive);
            onSaved(updated);
            toast.success(`"${course.title}" ${isActive ? 'enabled' : 'disabled'}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setTogglingId(null);
        }
    };

    const confirmDelete = async () => {
        try {
            await deleteCourse(deleting._id);
            setData((list) => list.filter((c) => c._id !== deleting._id));
            toast.success('Course deleted');
        } catch (err) {
            toast.error(getErrorMessage(err));
            throw err;
        }
    };

    return (
        <>
            <PageHeader
                title="Courses"
                description="Create, edit, enable or disable courses."
                actions={
                    <Button onClick={openCreate}>
                        <Plus /> New course
                    </Button>
                }
            />

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search by title…"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="pl-9"
                        aria-label="Search courses"
                    />
                </div>
                <Tabs value={statusFilter} onValueChange={setStatusFilter}>
                    <TabsList>
                        <TabsTrigger value="all">All</TabsTrigger>
                        <TabsTrigger value="active">Active</TabsTrigger>
                        <TabsTrigger value="inactive">Inactive</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !courses && <TableSkeleton />}

            {courses && visible.length === 0 && (
                <EmptyState
                    icon={Library}
                    title={courses.length === 0 ? 'No courses yet' : 'No courses match your filters'}
                    description={courses.length === 0 ? 'Create your first course to get started.' : undefined}
                    action={
                        courses.length === 0 && (
                            <Button onClick={openCreate}>
                                <Plus /> New course
                            </Button>
                        )
                    }
                />
            )}

            {visible.length > 0 && (
                <Card className="py-0">
                    <CardContent className="overflow-x-auto px-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-4">Course</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="hidden md:table-cell">Created</TableHead>
                                    <TableHead>Enabled</TableHead>
                                    <TableHead className="pr-4 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {visible.map((course) => (
                                    <TableRow key={course._id}>
                                        <TableCell className="pl-4">
                                            <div className="flex items-center gap-3">
                                                <CourseThumbnail
                                                    src={course.thumbnail}
                                                    alt=""
                                                    className="h-10 w-16 shrink-0 rounded-md"
                                                />
                                                <div className="min-w-0 max-w-xs">
                                                    <p className="truncate font-medium">{course.title}</p>
                                                    <p className="truncate text-xs text-muted-foreground">{course.description}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge status={course.isActive ? 'active' : 'inactive'} />
                                        </TableCell>
                                        <TableCell className="hidden text-muted-foreground md:table-cell">
                                            {formatDate(course.createdAt)}
                                        </TableCell>
                                        <TableCell>
                                            <Switch
                                                checked={course.isActive}
                                                disabled={togglingId === course._id}
                                                onCheckedChange={(v) => toggleStatus(course, v)}
                                                aria-label={`${course.isActive ? 'Disable' : 'Enable'} ${course.title}`}
                                            />
                                        </TableCell>
                                        <TableCell className="pr-4 text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon-sm" aria-label="Course actions">
                                                        <MoreHorizontal />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => openEdit(course)}>
                                                        <Pencil /> Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <Link to={`/admin/courses/${course._id}/students`}>
                                                            <Users /> Enrolled students
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem variant="destructive" onClick={() => setDeleting(course)}>
                                                        <Trash2 /> Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}

            <CourseFormDialog open={formOpen} onOpenChange={setFormOpen} course={editing} onSaved={onSaved} />

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(v) => !v && setDeleting(null)}
                title="Delete course?"
                description={
                    deleting &&
                    `"${deleting.title}" will be permanently deleted. Courses with enrolled students cannot be deleted — disable them instead.`
                }
                confirmLabel="Delete"
                destructive
                onConfirm={confirmDelete}
            />
        </>
    );
}
