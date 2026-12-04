import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Clock, HelpCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import useAsync from '@/hooks/useAsync';
import { adminDeleteQuestion, adminGetTest, adminSetTestStatus } from '@/services/testService';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import StatusBadge from '@/components/common/StatusBadge';
import TestFormDialog from '@/components/tests/TestFormDialog';
import QuestionFormDialog from '@/components/tests/QuestionFormDialog';
import { getErrorMessage } from '@/lib/errors';
import { plural } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function TestEditorPage() {
    const { id } = useParams();
    const { data: test, setData, loading, error, reload } = useAsync(() => adminGetTest(id), [id]);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [questionOpen, setQuestionOpen] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [deletingQuestion, setDeletingQuestion] = useState(null);
    const [toggling, setToggling] = useState(false);

    // Write responses don't populate `course`; keep the populated one we already have.
    const merge = (updated) => setData((prev) => ({ ...updated, course: prev?.course ?? updated.course }));

    const toggleActive = async (isActive) => {
        setToggling(true);
        try {
            merge(await adminSetTestStatus(id, isActive));
            toast.success(isActive ? 'Test activated — students can now take it' : 'Test deactivated');
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setToggling(false);
        }
    };

    const confirmDeleteQuestion = async () => {
        try {
            merge(await adminDeleteQuestion(id, deletingQuestion._id));
            toast.success('Question removed');
        } catch (err) {
            toast.error(getErrorMessage(err));
            throw err;
        }
    };

    const openAdd = () => {
        setEditingQuestion(null);
        setQuestionOpen(true);
    };

    return (
        <>
            <Button variant="ghost" asChild className="mb-4 -ml-2">
                <Link to="/admin/tests">
                    <ArrowLeft /> Back to tests
                </Link>
            </Button>

            {error && <ErrorState message={error} onRetry={reload} />}

            {loading && !test && (
                <div className="space-y-4">
                    <Skeleton className="h-32 w-full rounded-xl" />
                    <Skeleton className="h-48 w-full rounded-xl" />
                </div>
            )}

            {test && (
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardDescription>{test.course?.title}</CardDescription>
                            <CardTitle className="flex flex-wrap items-center gap-2 text-2xl">
                                {test.title}
                                <StatusBadge status={test.isActive ? 'active' : 'inactive'} />
                            </CardTitle>
                            <CardAction>
                                <Button variant="outline" size="sm" onClick={() => setDetailsOpen(true)}>
                                    <Pencil /> Edit details
                                </Button>
                            </CardAction>
                        </CardHeader>
                        <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-3">
                            <span className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="size-4" /> {test.durationMinutes} minutes
                            </span>
                            <span className="flex items-center gap-2 text-sm text-muted-foreground">
                                <HelpCircle className="size-4" /> {plural(test.questions.length, 'question')}
                            </span>
                            <div className="flex items-center gap-2 sm:ml-auto">
                                <Switch
                                    id="active"
                                    checked={test.isActive}
                                    disabled={toggling || (!test.isActive && test.questions.length === 0)}
                                    onCheckedChange={toggleActive}
                                />
                                <Label htmlFor="active">{test.isActive ? 'Active' : 'Inactive'}</Label>
                            </div>
                        </CardContent>
                    </Card>

                    {!test.isActive && test.questions.length === 0 && (
                        <Alert>
                            <HelpCircle />
                            <AlertDescription>Add at least one question before activating this test.</AlertDescription>
                        </Alert>
                    )}

                    <section>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-semibold">Questions</h2>
                            <Button onClick={openAdd}>
                                <Plus /> Add question
                            </Button>
                        </div>

                        {test.questions.length === 0 ? (
                            <EmptyState
                                icon={HelpCircle}
                                title="No questions yet"
                                description="Add multiple-choice questions with one correct answer each."
                                action={
                                    <Button onClick={openAdd}>
                                        <Plus /> Add question
                                    </Button>
                                }
                            />
                        ) : (
                            <ol className="space-y-4">
                                {test.questions.map((q, qi) => (
                                    <li key={q._id}>
                                        <Card>
                                            <CardHeader>
                                                <CardDescription>Question {qi + 1}</CardDescription>
                                                <CardTitle className="leading-relaxed whitespace-pre-line">{q.questionText}</CardTitle>
                                                <CardAction className="flex gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        aria-label="Edit question"
                                                        onClick={() => {
                                                            setEditingQuestion(q);
                                                            setQuestionOpen(true);
                                                        }}
                                                    >
                                                        <Pencil />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        aria-label="Delete question"
                                                        onClick={() => setDeletingQuestion(q)}
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                </CardAction>
                                            </CardHeader>
                                            <CardContent>
                                                <ul className="grid gap-2 sm:grid-cols-2">
                                                    {q.options.map((o, oi) => (
                                                        <li
                                                            key={o._id}
                                                            className={cn(
                                                                'flex items-start gap-2 rounded-lg border p-2 text-sm',
                                                                o.isCorrect &&
                                                                    'border-emerald-500 bg-emerald-50 font-medium dark:bg-emerald-950/40'
                                                            )}
                                                        >
                                                            {o.isCorrect ? (
                                                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                                                            ) : (
                                                                <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                                            )}
                                                            <span>
                                                                <span className="text-muted-foreground">{String.fromCharCode(65 + oi)}.</span>{' '}
                                                                {o.optionText}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </CardContent>
                                        </Card>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </div>
            )}

            <TestFormDialog open={detailsOpen} onOpenChange={setDetailsOpen} test={test} onSaved={merge} />

            <QuestionFormDialog
                open={questionOpen}
                onOpenChange={setQuestionOpen}
                testId={id}
                question={editingQuestion}
                onSaved={merge}
            />

            <ConfirmDialog
                open={Boolean(deletingQuestion)}
                onOpenChange={(v) => !v && setDeletingQuestion(null)}
                title="Delete this question?"
                description="This cannot be undone."
                confirmLabel="Delete"
                destructive
                onConfirm={confirmDeleteQuestion}
            />
        </>
    );
}
