import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ImageUp, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { createCourse, updateCourse } from '@/services/courseService';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import FormField from '@/components/common/FormField';
import { fileUrl } from '@/lib/api';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';
import { THUMBNAIL_TYPES, hasErrors, validateCourse } from '@/lib/validators';

const EMPTY = { title: '', description: '', isActive: true };

/** Create (course = null) or edit a course. Calls onSaved(course) on success. */
export default function CourseFormDialog({ open, onOpenChange, course, onSaved }) {
    const isEdit = Boolean(course);
    const [values, setValues] = useState(EMPTY);
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);
    const fileInput = useRef(null);

    useEffect(() => {
        if (!open) return;
        setValues(course ? { title: course.title, description: course.description, isActive: course.isActive } : EMPTY);
        setFile(null);
        setPreview(course?.thumbnail ? fileUrl(course.thumbnail) : null);
        setErrors({});
        setFormError('');
    }, [open, course]);

    // Revoke object URLs created for local previews.
    useEffect(() => {
        if (!file) return undefined;
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const set = (name, value) => {
        setValues((v) => ({ ...v, [name]: value }));
        if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
    };

    const onFile = (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const validation = validateCourse({ title: 'x', description: 'x' }, f);
        if (validation.thumbnail) {
            setErrors((er) => ({ ...er, thumbnail: validation.thumbnail }));
            return;
        }
        setErrors((er) => ({ ...er, thumbnail: undefined }));
        setFile(f);
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        const validation = validateCourse(values, file);
        setErrors(validation);
        if (hasErrors(validation)) return;

        setSaving(true);
        try {
            const saved = isEdit ? await updateCourse(course._id, values, file) : await createCourse(values, file);
            toast.success(isEdit ? 'Course updated' : 'Course created');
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
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{isEdit ? 'Edit course' : 'New course'}</DialogTitle>
                    <DialogDescription>
                        {isEdit ? 'Update the course details.' : 'Fill in the details to create a course.'}
                    </DialogDescription>
                </DialogHeader>

                <form id="course-form" onSubmit={onSubmit} noValidate className="space-y-4">
                    {formError && (
                        <Alert variant="destructive">
                            <AlertCircle />
                            <AlertDescription>{formError}</AlertDescription>
                        </Alert>
                    )}

                    <FormField id="title" label="Title" error={errors.title} required>
                        <Input
                            id="title"
                            value={values.title}
                            maxLength={150}
                            onChange={(e) => set('title', e.target.value)}
                            aria-invalid={Boolean(errors.title)}
                            placeholder="e.g. Introduction to JavaScript"
                        />
                    </FormField>

                    <FormField
                        id="description"
                        label="Description"
                        error={errors.description}
                        hint={`${values.description.length}/5000`}
                        required
                    >
                        <Textarea
                            id="description"
                            rows={5}
                            value={values.description}
                            maxLength={5000}
                            onChange={(e) => set('description', e.target.value)}
                            aria-invalid={Boolean(errors.description)}
                            placeholder="What will students learn?"
                        />
                    </FormField>

                    <FormField id="thumbnail" label="Thumbnail" error={errors.thumbnail} hint="JPG, PNG or WEBP, max 2 MB">
                        <input
                            ref={fileInput}
                            id="thumbnail"
                            type="file"
                            accept={THUMBNAIL_TYPES.join(',')}
                            className="hidden"
                            onChange={onFile}
                        />
                        {preview ? (
                            <div className="relative overflow-hidden rounded-lg border">
                                <img src={preview} alt="Thumbnail preview" className="aspect-video w-full object-cover" />
                                <div className="absolute top-2 right-2 flex gap-2">
                                    <Button type="button" size="sm" variant="secondary" onClick={() => fileInput.current?.click()}>
                                        Change
                                    </Button>
                                    {file && (
                                        <Button
                                            type="button"
                                            size="icon-sm"
                                            variant="secondary"
                                            aria-label="Remove selected image"
                                            onClick={() => {
                                                setFile(null);
                                                setPreview(course?.thumbnail ? fileUrl(course.thumbnail) : null);
                                            }}
                                        >
                                            <X />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => fileInput.current?.click()}
                                className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground transition-colors hover:bg-muted/50"
                            >
                                <ImageUp className="size-6" />
                                Click to upload an image
                            </button>
                        )}
                    </FormField>

                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <div>
                            <Label htmlFor="isActive">Active</Label>
                            <p className="text-xs text-muted-foreground">Only active courses are visible to students.</p>
                        </div>
                        <Switch id="isActive" checked={values.isActive} onCheckedChange={(v) => set('isActive', v)} />
                    </div>
                </form>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form="course-form" disabled={saving}>
                        {saving && <Loader2 className="animate-spin" />}
                        {isEdit ? 'Save changes' : 'Create course'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
