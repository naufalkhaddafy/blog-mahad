import { cn } from '@/lib/utils';
import { BookOpen } from 'lucide-react';

export const EmptyPost = ({
    className,
    children,
}: {
    className?: string;
    children?: React.ReactNode;
}) => {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center gap-3 py-10 text-center',
                className,
            )}
        >
            <span className="bg-secondary text-gold-strong inline-flex size-12 items-center justify-center rounded-full">
                <BookOpen className="size-5" />
            </span>
            <p className="text-muted-foreground max-w-sm text-sm lg:text-base">{children}</p>
        </div>
    );
};
