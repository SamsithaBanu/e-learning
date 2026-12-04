import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import useAsync from '@/hooks/useAsync';
import { listAllCourses } from '@/services/courseService';
import { adminDeleteTest, adminListTests, adminSetTestStatus } from '@/services/testService';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import PageHeader from '@/components/common/PageHeader';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import StatusBadge from '@/components/common/StatusBadge';
import { TableSkeleton } from '@/components/common/LoadingState';
import TestFormDialog from '@/components/tests/TestFormDialog';
import { formatDate } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';

const loadAll = async () => {
    const [tests, courses] = await Promise.all([adminListTests(), listAllCourses()]);
    return { tests, courses };
};

export default function AdminTestsPage() {
    const navigate = useNavigate();
    const { data, setData, loading, error, reload } = useAsync(loadAll, []);
    const [courseFilter, setCourseFilter] = useState('all');
    const [formOpen, setFormOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);
    const [togglingId, setTogglingId] = useState(null);

    const tests = useMemo(
        () => (data?.tests ?? []).filter((t) => courseFilter === 'all' || t.course?._id === courseFilter),
        [data, courseFilter]
    );

    const patchTest = (id, patch) =>
        setData((d) => ({ ...d, tests: d.tests.map((t) => (t._id === id ? { ...t, ...patch } : t)) }));

    const toggleStatus = async (test, isActive) => {
        setTogglingId(test._id);
        try {
            const updated = await adminSetTestStatus(test._id, isActive);
            patchTest(test._id, { isActive: updated.isActive });
            toast.success(`"${test.title}" ${isActive ? 'activated' : 'deactivated'}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setTogglingId(null);
        }
    };

    const confirmDelete = async () => {
        try {
            await adminDeleteTest(deleting._id);
            setData((d) => ({ ...d, tests: d.tests.filter((t) => t._id !== deleting._id) }));
            toast.success('Test deleted');
        } catch (err) {
            toast.error(getErrorMessage(err));
            throw err;
        }
    };

    return (
        <>
            <PageHeader
                title="Tests"
                description="Create online tests, add questions and control when students can take them."
                actions={
                    <Button onClick={() => setFormOpen(true)} disabled={!data}>
                        <Plus /> New test
                    </Button>
                }
            />

            {data && data.courses.length > 0 && (
                <div className="mb-4">
                    <Select value={courseFilter} onValueChange={setCourseFilter}>
                        <SelectTrigger className="w-full sm:w-64" aria-label="Filter by course">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All courses</SelectItem>
                            {data.courses.map((c) => (
                                <SelectItem key={c._id} value={c._id}>
                                    {c.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}

            {error && <ErrorState message={error} onRetry={reload} />}
            {loading && !data && <TableSkeleton />}

            {data && tests.length === 0 && (
                <EmptyState
                    icon={ClipboardList}
                    title={data.tests.length === 0 ? 'No tests yet' : 'No tests for this course'}
                    description={
                        data.courses.length === 0
                            ? 'Create a course first, then add tests to it.'
                            : 'Create a test, add multiple-choice questions, then activate it.'
                    }
                    action={
                        data.courses.length === 0 ? (
                            <Button asChild>
                                <Link to="/admin/courses?new=1">Create a course</Link>
                            </Button>
                        ) : (
                            <Button onClick={() => setFormOpen(true)}>
                                <Plus /> New test
                            </Button>
                        )
                    }
                />
            )}

            {tests.length > 0 && (
                <Card className="py-0">
                    <CardContent className="overflow-x-auto px-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-4">Test</TableHead>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Questions</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Active</TableHead>
                                    <TableHead className="pr-4 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tests.map((t) => {
                                    const cannotActivate = !t.isActive && t.questionCount === 0;
                                    const toggle = (
                                        <Switch
                                            checked={t.isActive}
                                            disabled={togglingId === t._id || cannotActivate}
                                            onCheckedChange={(v) => toggleStatus(t, v)}
                                            aria-label={`${t.isActive ? 'Deactivate' : 'Activate'} ${t.title}`}
                                        />
                                    );
                                    return (
                                        <TableRow key={t._id}>
                                            <TableCell className="pl-4">
                                                <Link to={`/admin/tests/${t._id}`} className="font-medium hover:underline">
                                                    {t.title}
                                                </Link>
                                                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                    <Clock className="size-3" /> {t.durationMinutes} min · created {formatDate(t.createdAt)}
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">{t.course?.title ?? '—'}</TableCell>
                                            <TableCell className="tabular-nums">{t.questionCount}</TableCell>
                                            <TableCell>
                                                <StatusBadge status={t.isActive ? 'active' : 'inactive'} />
                                            </TableCell>
                                            <TableCell>
                                                {cannotActivate ? (
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <span>{toggle}</span>
                                                        </TooltipTrigger>
                                                        <TooltipContent>Add at least one question first</TooltipContent>
                                                    </Tooltip>
                                                ) : (
                                                    toggle
                                                )}
                                            </TableCell>
                                            <TableCell className="pr-4 text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon-sm" aria-label="Test actions">
                                                            <MoreHorizontal />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => navigate(`/admin/tests/${t._id}`)}>
                                                            <Pencil /> Manage questions
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem variant="destructive" onClick={() => setDeleting(t)}>
                                                            <Trash2 /> Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}

            <TestFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                courses={data?.courses ?? []}
                defaultCourseId={courseFilter !== 'all' ? courseFilter : undefined}
                onSaved={(test) => navigate(`/admin/tests/${test._id}`)}
            />

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(v) => !v && setDeleting(null)}
                title="Delete test?"
                description={
                    deleting &&
                    `"${deleting.title}" and its questions will be permanently deleted. Tests that students have already attempted cannot be deleted — deactivate them instead.`
                }
                confirmLabel="Delete"
                destructive
                onConfirm={confirmDelete}
            />
        </>
    );
}
