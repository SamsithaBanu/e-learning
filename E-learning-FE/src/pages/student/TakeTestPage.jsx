import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock,
    HelpCircle,
    Loader2,
    Send,
    Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import useAsync from '@/hooks/useAsync';
import { listAvailableTests, startTest, submitTest } from '@/services/testService';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ErrorState from '@/components/common/ErrorState';
import ScoreBadge from '@/components/common/ScoreBadge';
import { formatDuration } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

const storageKey = (testId) => `test-answers-${testId}`;

const loadSaved = (testId) => {
    try {
        return JSON.parse(sessionStorage.getItem(storageKey(testId))) || {};
    } catch {
        return {};
    }
};

async function loadTestInfo(id) {
    const tests = await listAvailableTests();
    const test = tests.find((t) => t._id === id);
    if (!test) {
        const err = new Error('This test is not available. You may not be enrolled in its course, or it is no longer active.');
        throw err;
    }
    return test;
}

export default function TakeTestPage() {
    const { id } = useParams();
    const { data: info, loading, error, reload } = useAsync(() => loadTestInfo(id), [id]);

    const [session, setSession] = useState(null); // response of /start
    const [starting, setStarting] = useState(false);
    const [startError, setStartError] = useState('');
    const [answers, setAnswers] = useState(() => loadSaved(id)); // { questionId: optionId }
    const [current, setCurrent] = useState(0);
    const [remaining, setRemaining] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [submitError, setSubmitError] = useState('');
    const deadlineRef = useRef(null);
    const submittedRef = useRef(false);

    // Resume automatically if the attempt was already started (e.g. page refresh).
    const begin = useCallback(async () => {
        setStarting(true);
        setStartError('');
        try {
            const data = await startTest(id);
            deadlineRef.current = Date.now() + data.remainingSeconds * 1000;
            setRemaining(data.remainingSeconds);
            setSession(data);
        } catch (err) {
            setStartError(getErrorMessage(err));
        } finally {
            setStarting(false);
        }
    }, [id]);

    useEffect(() => {
        if (info?.status === 'in_progress' && !session && !starting && !startError) begin();
    }, [info, session, starting, startError, begin]);

    // Persist answers so a refresh does not lose them.
    useEffect(() => {
        if (session && !result) sessionStorage.setItem(storageKey(id), JSON.stringify(answers));
    }, [answers, id, session, result]);

    const doSubmit = useCallback(
        async ({ auto = false } = {}) => {
            if (submittedRef.current || !session) return;
            submittedRef.current = true;
            setSubmitting(true);
            setSubmitError('');
            try {
                const payload = Object.entries(answers).map(([questionId, selectedOptionId]) => ({
                    questionId,
                    selectedOptionId,
                }));
                const res = await submitTest(id, payload);
                sessionStorage.removeItem(storageKey(id));
                setResult(res);
                toast.success(auto ? 'Time is up — your answers were submitted.' : 'Test submitted!');
            } catch (err) {
                const status = err.response?.status;
                // 409 = already submitted; 400 after deadline = attempt closed. Neither can be retried.
                if (status === 409 || (status === 400 && /time limit/i.test(err.response?.data?.message || ''))) {
                    sessionStorage.removeItem(storageKey(id));
                    setResult({ blocked: true, message: getErrorMessage(err) });
                } else {
                    submittedRef.current = false;
                    setSubmitError(getErrorMessage(err));
                    toast.error(getErrorMessage(err));
                }
            } finally {
                setSubmitting(false);
                setConfirmOpen(false);
            }
        },
        [answers, id, session]
    );

    // Countdown; auto-submit when it reaches zero.
    useEffect(() => {
        if (!session || result) return undefined;
        const tick = () => {
            const secs = Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000));
            setRemaining(secs);
            if (secs <= 0) doSubmit({ auto: true });
        };
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [session, result, doSubmit]);

    // Warn before leaving mid-test.
    useEffect(() => {
        if (!session || result) return undefined;
        const handler = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [session, result]);

    /* ---------- render states ---------- */

    if (error) {
        return (
            <div className="mx-auto max-w-2xl space-y-4">
                <BackLink />
                <ErrorState title="Test unavailable" message={error} onRetry={reload} />
            </div>
        );
    }

    if (loading || !info || (info.status === 'in_progress' && !session && !startError)) {
        return (
            <div className="mx-auto max-w-2xl space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-64 w-full rounded-xl" />
            </div>
        );
    }

    if (result) return <ResultView info={info} result={result} />;

    if (info.status === 'submitted' || info.status === 'expired') {
        return (
            <ResultView
                info={info}
                result={{ blocked: true, message: 'You have already taken this test. Each test can only be submitted once.' }}
            />
        );
    }

    if (!session) {
        return (
            <div className="mx-auto max-w-2xl space-y-4">
                <BackLink />
                <Card>
                    <CardHeader>
                        <CardDescription>{info.course.title}</CardDescription>
                        <CardTitle className="text-2xl">{info.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-lg border p-3">
                                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Clock className="size-3" /> Duration
                                </p>
                                <p className="text-lg font-semibold">{info.durationMinutes} min</p>
                            </div>
                            <div className="rounded-lg border p-3">
                                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <HelpCircle className="size-3" /> Questions
                                </p>
                                <p className="text-lg font-semibold">{info.questionCount}</p>
                            </div>
                        </div>
                        <Alert>
                            <AlertTriangle />
                            <AlertTitle>Before you start</AlertTitle>
                            <AlertDescription>
                                <ul className="list-disc space-y-1 pl-4">
                                    <li>The timer starts as soon as you click Start and keeps running if you leave.</li>
                                    <li>You can submit this test only once.</li>
                                    <li>Answers are submitted automatically when time runs out.</li>
                                </ul>
                            </AlertDescription>
                        </Alert>
                        {startError && (
                            <Alert variant="destructive">
                                <AlertCircle />
                                <AlertDescription>{startError}</AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full sm:w-auto" onClick={begin} disabled={starting}>
                            {starting && <Loader2 className="animate-spin" />}
                            Start test
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    const questions = session.questions;
    const question = questions[current];
    const answeredCount = questions.filter((q) => answers[q._id]).length;
    const unanswered = questions.length - answeredCount;
    const lowTime = remaining !== null && remaining <= 60;

    return (
        <div className="mx-auto max-w-4xl space-y-4">
            {/* Sticky header with timer */}
            <div className="sticky top-14 z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="truncate font-semibold">{session.test.title}</p>
                        <p className="text-xs text-muted-foreground">
                            {answeredCount} of {questions.length} answered
                        </p>
                    </div>
                    <div
                        className={cn(
                            'flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-lg tabular-nums',
                            lowTime && 'animate-pulse border-destructive text-destructive'
                        )}
                        aria-live="polite"
                        aria-label="Time remaining"
                    >
                        <Clock className="size-4" />
                        {formatDuration(remaining ?? 0)}
                    </div>
                </div>
                <Progress value={(answeredCount / Math.max(questions.length, 1)) * 100} className="mt-3" />
            </div>

            {submitError && (
                <Alert variant="destructive">
                    <AlertCircle />
                    <AlertTitle>Submission failed</AlertTitle>
                    <AlertDescription>{submitError} Your answers are saved — try submitting again.</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
                <Card>
                    <CardHeader>
                        <CardDescription>
                            Question {current + 1} of {questions.length}
                        </CardDescription>
                        <CardTitle className="text-lg leading-relaxed whitespace-pre-line">{question.questionText}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RadioGroup
                            value={answers[question._id] ?? ''}
                            onValueChange={(value) => setAnswers((a) => ({ ...a, [question._id]: value }))}
                            className="gap-3"
                        >
                            {question.options.map((opt, i) => {
                                const inputId = `${question._id}-${opt._id}`;
                                const selected = answers[question._id] === opt._id;
                                return (
                                    <Label
                                        key={opt._id}
                                        htmlFor={inputId}
                                        className={cn(
                                            'flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal transition-colors hover:bg-muted/60',
                                            selected && 'border-primary bg-primary/5'
                                        )}
                                    >
                                        <RadioGroupItem value={opt._id} id={inputId} className="mt-0.5" />
                                        <span className="font-medium text-muted-foreground">{String.fromCharCode(65 + i)}.</span>
                                        <span className="leading-relaxed">{opt.optionText}</span>
                                    </Label>
                                );
                            })}
                        </RadioGroup>
                    </CardContent>
                    <CardFooter className="justify-between gap-2">
                        <Button variant="outline" onClick={() => setCurrent((c) => c - 1)} disabled={current === 0}>
                            <ChevronLeft /> Previous
                        </Button>
                        {current < questions.length - 1 ? (
                            <Button variant="outline" onClick={() => setCurrent((c) => c + 1)}>
                                Next <ChevronRight />
                            </Button>
                        ) : (
                            <Button onClick={() => setConfirmOpen(true)} disabled={submitting}>
                                <Send /> Submit test
                            </Button>
                        )}
                    </CardFooter>
                </Card>

                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle className="text-sm">Questions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-6 gap-2 lg:grid-cols-4">
                            {questions.map((q, i) => (
                                <button
                                    key={q._id}
                                    type="button"
                                    onClick={() => setCurrent(i)}
                                    aria-label={`Go to question ${i + 1}${answers[q._id] ? ' (answered)' : ''}`}
                                    className={cn(
                                        'flex aspect-square items-center justify-center rounded-md border text-sm font-medium transition-colors',
                                        answers[q._id] ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
                                        i === current && 'ring-2 ring-ring ring-offset-2 ring-offset-background'
                                    )}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                        <Button className="mt-4 w-full" onClick={() => setConfirmOpen(true)} disabled={submitting}>
                            {submitting ? <Loader2 className="animate-spin" /> : <Send />}
                            Submit
                        </Button>
                    </CardContent>
                </Card>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Submit your answers?"
                description={
                    unanswered > 0
                        ? `You have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}. Unanswered questions score zero. You cannot change your answers after submitting.`
                        : 'You have answered every question. You cannot change your answers after submitting.'
                }
                confirmLabel="Submit test"
                onConfirm={() => doSubmit()}
            />
        </div>
    );
}

function BackLink() {
    return (
        <Button variant="ghost" asChild className="-ml-2">
            <Link to="/tests">
                <ArrowLeft /> Back to tests
            </Link>
        </Button>
    );
}

function ResultView({ info, result }) {
    if (result.blocked) {
        return (
            <div className="mx-auto max-w-xl space-y-4">
                <BackLink />
                <Alert>
                    <AlertTriangle />
                    <AlertTitle>{info.title}</AlertTitle>
                    <AlertDescription>
                        <p>{result.message}</p>
                        <Button variant="outline" size="sm" className="mt-3" asChild>
                            <Link to="/results">View my results</Link>
                        </Button>
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-xl">
            <Card className="text-center">
                <CardHeader className="items-center">
                    <div className="mx-auto mb-2 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Trophy className="size-8" />
                    </div>
                    <CardTitle className="text-2xl">Test submitted</CardTitle>
                    <CardDescription>{result.title}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-5xl font-bold tabular-nums">{result.percentage}%</p>
                    <p className="text-muted-foreground">
                        You scored <ScoreBadge score={result.score} total={result.total} />
                    </p>
                    <Progress value={result.percentage} />
                </CardContent>
                <CardFooter className="justify-center gap-2">
                    <Button variant="outline" asChild>
                        <Link to="/tests">Back to tests</Link>
                    </Button>
                    <Button asChild>
                        <Link to="/results">All results</Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
