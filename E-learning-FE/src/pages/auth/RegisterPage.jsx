import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { homePathFor, useAuth } from '@/context/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormField from '@/components/common/FormField';
import PasswordInput from '@/components/common/PasswordInput';
import AuthShell from './AuthShell';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';
import { hasErrors, validateRegister } from '@/lib/validators';

export default function RegisterPage() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const onChange = (e) => {
        const { name, value } = e.target;
        setValues((v) => ({ ...v, [name]: value }));
        if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        const validation = validateRegister(values);
        setErrors(validation);
        if (hasErrors(validation)) return;

        setSubmitting(true);
        try {
            const user = await register({
                name: values.name.trim(),
                email: values.email.trim(),
                password: values.password,
            });
            toast.success('Account created. Welcome!');
            navigate(homePathFor(user), { replace: true });
        } catch (err) {
            setErrors(getFieldErrors(err));
            setFormError(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const field = (name, label, props = {}) => (
        <FormField id={name} label={label} error={errors[name]} required hint={props.hint}>
            {props.password ? (
                <PasswordInput
                    id={name}
                    name={name}
                    value={values[name]}
                    onChange={onChange}
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors[name])}
                />
            ) : (
                <Input
                    id={name}
                    name={name}
                    type={props.type || 'text'}
                    autoComplete={props.autoComplete}
                    placeholder={props.placeholder}
                    value={values[name]}
                    onChange={onChange}
                    aria-invalid={Boolean(errors[name])}
                />
            )}
        </FormField>
    );

    return (
        <AuthShell
            title="Create a student account"
            description="Register to browse courses and take tests."
            footer={
                <>
                    Already have an account?{' '}
                    <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
                        Log in
                    </Link>
                </>
            }
        >
            <form onSubmit={onSubmit} noValidate className="space-y-4">
                {formError && (
                    <Alert variant="destructive">
                        <AlertCircle />
                        <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                )}
                {field('name', 'Full name', { autoComplete: 'name', placeholder: 'Jane Doe' })}
                {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
                {field('password', 'Password', { password: true, hint: 'At least 8 characters' })}
                {field('confirmPassword', 'Confirm password', { password: true })}
                <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting && <Loader2 className="animate-spin" />}
                    {submitting ? 'Creating account…' : 'Create account'}
                </Button>
            </form>
        </AuthShell>
    );
}
