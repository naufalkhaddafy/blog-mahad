import { cn } from '@/lib/utils';

export const EqualizerBars = ({
    playing = true,
    className,
    barClassName,
}: {
    playing?: boolean;
    className?: string;
    barClassName?: string;
}) => {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'inline-flex h-3.5 items-end gap-[2px]',
                playing && 'kis-eq-playing',
                className,
            )}
        >
            <span className={cn('kis-eq-bar bg-current h-full w-[2.5px] rounded-full', barClassName)} />
            <span className={cn('kis-eq-bar bg-current h-full w-[2.5px] rounded-full', barClassName)} />
            <span className={cn('kis-eq-bar bg-current h-full w-[2.5px] rounded-full', barClassName)} />
        </span>
    );
};
