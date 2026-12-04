import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { fileUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

export default function CourseThumbnail({ src, alt, className }) {
    const [failed, setFailed] = useState(false);
    const url = fileUrl(src);

    if (!url || failed) {
        return (
            <div className={cn('flex items-center justify-center bg-gradient-to-br from-primary/15 to-primary/5', className)}>
                <BookOpen className="size-8 text-primary/60" />
            </div>
        );
    }
    return (
        <img
            src={url}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className={cn('object-cover', className)}
        />
    );
}
