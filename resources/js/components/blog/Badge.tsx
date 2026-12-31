import { cn } from '@/lib/utils';

const Badge = ({ children, className }: { children: React.ReactNode; className?: string }) => {
    return (
        <span
            className={cn(
                'rounded-sm bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground',
                className,
            )}
        >
            {children}
        </span>
    );
};

export default Badge;
