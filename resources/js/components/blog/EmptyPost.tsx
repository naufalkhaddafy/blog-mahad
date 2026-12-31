import { BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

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
                'col-span-5 flex flex-col items-center gap-2 py-10 text-center text-muted-foreground',
                className,
            )}
        >
            <BookOpen className="size-8 opacity-50" />
            <p className="text-sm lg:text-base">{children}</p>
        </div>
    );
};
