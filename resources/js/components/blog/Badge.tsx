import { cn } from '@/lib/utils';

const Badge = ({
    children,
    variant = 'default',
    className,
}: {
    children: React.ReactNode;
    variant?: 'default' | 'gold' | 'primary';
    className?: string;
}) => {
    const styles = {
        default: 'bg-secondary text-secondary-foreground',
        gold: 'bg-gold/15 text-gold-strong',
        primary: 'bg-primary text-primary-foreground',
    }[variant];

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-semibold tracking-wide',
                styles,
                className,
            )}
        >
            {children}
        </span>
    );
};

export default Badge;
