import { AlertCircle, RotateCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function ErrorState({ title = 'Could not load data', message, onRetry }) {
    return (
        <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>{title}</AlertTitle>
            <AlertDescription>
                <p>{message}</p>
                {onRetry && (
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => onRetry()}>
                        <RotateCw /> Try again
                    </Button>
                )}
            </AlertDescription>
        </Alert>
    );
}
