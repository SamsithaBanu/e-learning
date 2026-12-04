import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Circle, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminAddQuestion, adminUpdateQuestion } from '@/services/testService';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import FormField from '@/components/common/FormField';
import { getErrorMessage } from '@/lib/errors';
import { hasErrors, validateQuestion } from '@/lib/validators';
import { cn } from '@/lib/utils';

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;
let keySeed = 0;
const blankOption = () => ({ key: ++keySeed, optionText: '', isCorrect: false });

/** Add (question = null) or edit a multiple-choice question of a test. */
export default function QuestionFormDialog({ open, onOpenChange, testId, question, onSaved }) {
    const isEdit = Boolean(question);
    const [questionText, setQuestionText] = useState('');
    const [options, setOptions] = useState([]);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        setQuestionText(question?.questionText ?? '');
        setOptions(
            question
                ? question.options.map((o) => ({ key: ++keySeed, optionText: o.optionText, isCorrect: o.isCorrect }))
                : [blankOption(), blankOption(), blankOption(), blankOption()]
        );
        setErrors({});
        setFormError('');
    }, [open, question]);

    const updateOption = (key, patch) => {
        setOptions((opts) => opts.map((o) => (o.key === key ? { ...o, ...patch } : o)));
        setErrors((e) => ({ ...e, options: undefined }));
    };

    const markCorrect = (key) => {
        setOptions((opts) => opts.map((o) => ({ ...o, isCorrect: o.key === key })));
        setErrors((e) => ({ ...e, options: undefined }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        const validation = validateQuestion({ questionText, options });
        setErrors(validation);
        if (hasErrors(validation)) return;

        const payload = {
            questionText: questionText.trim(),
            options: options.map((o) => ({ optionText: o.optionText.trim(), isCorrect: o.isCorrect })),
        };
        setSaving(true);
        try {
            const test = isEdit
                ? await adminUpdateQuestion(testId, question._id, payload)
                : await adminAddQuestion(testId, payload);
            toast.success(isEdit ? 'Question updated' : 'Question added');
            onSaved(test);
            onOpenChange(false);
        } catch (err) {
            setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{isEdit ? 'Edit question' : 'Add question'}</DialogTitle>
                    <DialogDescription>
                        Add {MIN_OPTIONS}–{MAX_OPTIONS} answer options and mark the correct one.
                    </DialogDescription>
                </DialogHeader>

                <form id="question-form" onSubmit={onSubmit} noValidate className="space-y-4">
                    {formError && (
                        <Alert variant="destructive">
                            <AlertCircle />
                            <AlertDescription>{formError}</AlertDescription>
                        </Alert>
                    )}

                    <FormField id="questionText" label="Question" error={errors.questionText} required>
                        <Textarea
                            id="questionText"
                            rows={3}
                            maxLength={1000}
                            value={questionText}
                            onChange={(e) => {
                                setQuestionText(e.target.value);
                                setErrors((er) => ({ ...er, questionText: undefined }));
                            }}
                            aria-invalid={Boolean(errors.questionText)}
                            placeholder="Type the question…"
                        />
                    </FormField>

                    <div className="space-y-2">
                        <Label>
                            Answer options<span className="text-destructive">*</span>
                        </Label>
                        <p className="text-xs text-muted-foreground">Click the circle to mark the correct answer.</p>
                        <div className="space-y-2" role="radiogroup" aria-label="Correct answer">
                            {options.map((opt, i) => (
                                <div
                                    key={opt.key}
                                    className={cn(
                                        'flex items-center gap-2 rounded-lg border p-2',
                                        opt.isCorrect && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                                    )}
                                >
                                    <button
                                        type="button"
                                        role="radio"
                                        aria-checked={opt.isCorrect}
                                        aria-label={`Mark option ${i + 1} as correct`}
                                        onClick={() => markCorrect(opt.key)}
                                        className={cn(
                                            'shrink-0 rounded-full',
                                            opt.isCorrect ? 'text-emerald-600' : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        {opt.isCorrect ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}
                                    </button>
                                    <span className="w-5 text-sm font-medium text-muted-foreground">
                                        {String.fromCharCode(65 + i)}.
                                    </span>
                                    <Input
                                        value={opt.optionText}
                                        maxLength={500}
                                        onChange={(e) => updateOption(opt.key, { optionText: e.target.value })}
                                        placeholder={`Option ${i + 1}`}
                                        aria-label={`Option ${i + 1} text`}
                                        className="flex-1"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        disabled={options.length <= MIN_OPTIONS}
                                        onClick={() => setOptions((opts) => opts.filter((o) => o.key !== opt.key))}
                                        aria-label={`Remove option ${i + 1}`}
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                            ))}
                        </div>
                        {errors.options && (
                            <p className="text-xs text-destructive" role="alert">
                                {errors.options}
                            </p>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={options.length >= MAX_OPTIONS}
                            onClick={() => setOptions((opts) => [...opts, blankOption()])}
                        >
                            <Plus /> Add option
                        </Button>
                    </div>
                </form>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form="question-form" disabled={saving}>
                        {saving && <Loader2 className="animate-spin" />}
                        {isEdit ? 'Save question' : 'Add question'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
