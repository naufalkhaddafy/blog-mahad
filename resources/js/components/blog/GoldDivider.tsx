import { cn } from '@/lib/utils';

export const GoldDivider = ({
    className,
    tone = 'surface',
}: {
    className?: string;
    tone?: 'surface' | 'brand';
}) => {
    const lineClass = tone === 'brand' ? 'bg-gold/40' : 'bg-border';

    return (
        <div
            className={cn('flex items-center justify-center gap-3', className)}
            aria-hidden="true"
        >
            <span className="bg-gold h-1 w-1 rounded-full" />
            <span className={cn('h-px flex-1', lineClass)} />
            <span className="border-gold bg-gold/15 h-2 w-2 rotate-45 border" />
            <span className={cn('h-px flex-1', lineClass)} />
            <span className="bg-gold h-1 w-1 rounded-full" />
        </div>
    );
};

export const SectionHeading = ({
    kicker,
    title,
    subtitle,
    align = 'left',
    tone = 'surface',
    className,
}: {
    kicker: string;
    title: string;
    subtitle?: string;
    align?: 'left' | 'center';
    tone?: 'surface' | 'brand';
    className?: string;
}) => {
    const isBrand = tone === 'brand';
    return (
        <div className={cn(align === 'center' && 'text-center', className)}>
            <div
                className={cn(
                    'inline-flex items-center gap-2',
                    align === 'center' && 'justify-center',
                )}
            >
                <span className="bg-gold inline-block h-1.5 w-1.5 rotate-45" aria-hidden="true" />
                <p
                    className={cn(
                        'text-[11px] font-semibold tracking-[0.22em] uppercase',
                        isBrand ? 'text-gold' : 'text-gold-strong',
                    )}
                >
                    {kicker}
                </p>
            </div>
            <h2
                className={cn(
                    'font-heading mt-1.5 text-2xl font-bold tracking-tight lg:text-3xl',
                    isBrand ? 'text-brand-deep-foreground' : 'text-foreground',
                )}
            >
                {title}
            </h2>
            {subtitle && (
                <p
                    className={cn(
                        'mt-1.5 max-w-2xl text-sm lg:text-base',
                        align === 'center' && 'mx-auto',
                        isBrand ? 'text-brand-deep-foreground/75' : 'text-muted-foreground',
                    )}
                >
                    {subtitle}
                </p>
            )}
        </div>
    );
};
