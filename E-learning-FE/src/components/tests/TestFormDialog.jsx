import { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminCreateTest, adminUpdateTest } from '@/services/testService';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FormField from '@/components/common/FormField';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';
import { hasErrors, validateTest } from '@/lib/validators';

/**
 * Create (test = null) or edit a test's title / duration.
 * `courses` is the list used for the course picker when creating.
 */
export default function TestFormDialog({ open, onOpenChange, test, courses = [], defaultCourseId, onSaved }) {
    const isEdit = Boolean(test);
    const [values, setValues] = useState({ course: '', title: '', durationMinutes: '30' });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        setValues(
            test
                ? { course: test.course?._id ?? test.course, title: test.title, durationMinutes: String(test.durationMinutes) }
                : { course: defaultCourseId ?? '', title: '', durationMinutes: '30' }
        );
        setErrors({});
        setFormError('');
    }, [open, test, defaultCourseId]);

    const set = (name, value) => {
        setValues((v) => ({ ...v, [name]: value }));
        if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        const validation = validateTest(values, { requireCourse: !isEdit });
        setErrors(validation);
        if (hasErrors(validation)) return;

        const payload = { title: values.title.trim(), durationMinutes: Number(values.durationMinutes) };
        setSaving(true);
        try {
            const saved = isEdit
                ? await adminUpdateTest(test._id, payload)
                : await adminCreateTest({ ...payload, course: values.course });
            toast.success(isEdit ? 'Test updated' : 'Test created. Now add questions.');
            onSaved(saved);
            onOpenChange(false);
        } catch (err) {
            setErrors(getFieldErrors(err));
            setFormError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{isEdit ? 'Edit test' : 'New test'}</DialogTitle>
                    <DialogDescription>
                        {isEdit
                            ? 'Change the title or duration.'
                            : 'Tests are created inactive. Add questions, then activate it.'}
                    </DialogDescription>
                </DialogHeader>

                <form id="test-form" onSubmit={onSubmit} noValidate className="space-y-4">
                    {formError && (
                        <Alert variant="destructive">
                            <AlertCircle />
                            <AlertDescription>{formError}</AlertDescription>
                        </Alert>
                    )}

                    {!isEdit && (
                        <FormField id="course" label="Course" error={errors.course} required>
                            <Select value={values.course} onValueChange={(v) => set('course', v)}>
                                <SelectTrigger id="course" className="w-full" aria-invalid={Boolean(errors.course)}>
                                    <SelectValue placeholder={courses.length ? 'Select a course' : 'Create a course first'} />
                                </SelectTrigger>
                                <SelectContent>
                                    {courses.map((c) => (
                                        <SelectItem key={c._id} value={c._id}>
                                            {c.title}
                                            {!c.isActive && ' (inactive)'}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </FormField>
                    )}

                    <FormField id="test-title" label="Title" error={errors.title} required>
                        <Input
                            id="test-title"
                            value={values.title}
                            maxLength={150}
                            onChange={(e) => set('title', e.target.value)}
                            aria-invalid={Boolean(errors.title)}
                            placeholder="e.g. Module 1 quiz"
                        />
                    </FormField>

                    <FormField
                        id="durationMinutes"
                        label="Duration (minutes)"
                        error={errors.durationMinutes}
                        hint="Between 1 and 300 minutes"
                        required
                    >
                        <Input
                            id="durationMinutes"
                            type="number"
                            min={1}
                            max={300}
                            step={1}
                            inputMode="numeric"
                            value={values.durationMinutes}
                            onChange={(e) => set('durationMinutes', e.target.value)}
                            aria-invalid={Boolean(errors.durationMinutes)}
                        />
                    </FormField>
                </form>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form="test-form" disabled={saving}>
                        {saving && <Loader2 className="animate-spin" />}
                        {isEdit ? 'Save changes' : 'Create test'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
