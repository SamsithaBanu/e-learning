import { GraduationCap } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AuthShell({ title, description, children, footer }) {
    return (
        <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
            <div className="w-full max-w-md">
                <div className="mb-6 flex items-center justify-center gap-2 text-xl font-semibold">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <GraduationCap className="size-5" />
                    </div>
                    LearnHub
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-xl">{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </CardHeader>
                    <CardContent>{children}</CardContent>
                </Card>
                {footer && <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>}
            </div>
        </div>
    );
}
