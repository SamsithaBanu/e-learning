import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/** Label + control + inline error / hint. Pass the control as children. */
export default function FormField({ id, label, error, hint, required, className, children }) {
    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <Label htmlFor={id}>
                    {label}
                    {required && <span className="text-destructive">*</span>}
                </Label>
            )}
            {children}
            {error ? (
                <p id={`${id}-error`} className="text-xs text-destructive" role="alert">
                    {error}
                </p>
            ) : (
                hint && <p className="text-xs text-muted-foreground">{hint}</p>
            )}
        </div>
    );
}
