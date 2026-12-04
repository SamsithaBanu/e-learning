import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
import { hasErrors, validateLogin } from '@/lib/validators';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [values, setValues] = useState({ email: '', password: '' });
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
        const validation = validateLogin(values);
        setErrors(validation);
        if (hasErrors(validation)) return;

        setSubmitting(true);
        try {
            const user = await login({ email: values.email.trim(), password: values.password });
            toast.success(`Welcome back, ${user.name}!`);
            const from = location.state?.from?.pathname;
            const home = homePathFor(user);
            // Only go back to the requested page if it belongs to this role's area.
            const allowed = from && (user.role === 'admin' ? from.startsWith('/admin') : !from.startsWith('/admin'));
            navigate(allowed ? from : home, { replace: true });
        } catch (err) {
            setErrors(getFieldErrors(err));
            setFormError(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AuthShell
            title="Log in"
            description="Enter your email and password to continue."
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">
                        Register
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
                <FormField id="email" label="Email" error={errors.email} required>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={values.email}
                        onChange={onChange}
                        aria-invalid={Boolean(errors.email)}
                    />
                </FormField>
                <FormField id="password" label="Password" error={errors.password} required>
                    <PasswordInput
                        id="password"
                        name="password"
                        autoComplete="current-password"
                        value={values.password}
                        onChange={onChange}
                        aria-invalid={Boolean(errors.password)}
                    />
                </FormField>
                <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting && <Loader2 className="animate-spin" />}
                    {submitting ? 'Logging in…' : 'Log in'}
                </Button>
            </form>
        </AuthShell>
    );
}
