import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import CourseThumbnail from '@/components/common/CourseThumbnail';

/**
 * Course tile. Pass `progress` ({ progressPercent, completedTests, totalTests })
 * to show a progress bar, and `footer` for action buttons.
 */
export default function CourseCard({ course, to, progress, enrolled, footer }) {
    const body = (
        <>
            <CourseThumbnail src={course.thumbnail} alt={course.title} className="aspect-video w-full" />
            <CardContent className="flex-1 space-y-2 pt-4">
                <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 font-semibold leading-snug">{course.title}</h3>
                    {enrolled && (
                        <Badge variant="secondary" className="shrink-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 /> Enrolled
                        </Badge>
                    )}
                </div>
                <p className="line-clamp-3 text-sm text-muted-foreground">{course.description}</p>
                {progress && (
                    <div className="space-y-1 pt-2">
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>
                                {progress.completedTests}/{progress.totalTests} tests completed
                            </span>
                            <span className="font-medium text-foreground">{progress.progressPercent}%</span>
                        </div>
                        <Progress value={progress.progressPercent} />
                    </div>
                )}
            </CardContent>
        </>
    );

    return (
        <Card className="flex flex-col overflow-hidden pt-0 transition-shadow hover:shadow-md">
            {to ? (
                <Link to={to} className="flex flex-1 flex-col focus-visible:outline-none">
                    {body}
                </Link>
            ) : (
                body
            )}
            {footer && <CardFooter className="gap-2">{footer}</CardFooter>}
        </Card>
    );
}
