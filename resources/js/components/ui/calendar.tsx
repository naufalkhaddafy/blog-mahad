import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import * as React from 'react';
import { DayPicker } from 'react-day-picker';

function Calendar({
    className,
    classNames,
    showOutsideDays = true,
    ...props
}: React.ComponentProps<typeof DayPicker>) {
    return (
        <DayPicker
            showOutsideDays={showOutsideDays}
            className={cn('p-3', className)}
            classNames={{
                months: 'relative flex flex-col gap-4 sm:flex-row sm:gap-6',
                month: 'flex flex-col gap-3',
                month_caption: 'relative flex h-8 items-center justify-center',
                caption_label: 'text-sm font-semibold capitalize',
                nav: 'pointer-events-none absolute inset-x-0 top-0 z-10 flex h-8 items-center justify-between',
                button_previous: cn(
                    buttonVariants({ variant: 'outline' }),
                    'pointer-events-auto size-7 bg-transparent p-0 opacity-70 hover:opacity-100',
                ),
                button_next: cn(
                    buttonVariants({ variant: 'outline' }),
                    'pointer-events-auto size-7 bg-transparent p-0 opacity-70 hover:opacity-100',
                ),
                month_grid: 'w-full border-collapse',
                weekdays: 'flex',
                weekday: 'text-muted-foreground w-9 rounded-md text-center text-[0.75rem] font-medium',
                week: 'mt-1 flex w-full',
                day: 'relative size-9 p-0 text-center text-sm focus-within:relative focus-within:z-20',
                day_button: cn(
                    buttonVariants({ variant: 'ghost' }),
                    'size-9 cursor-pointer rounded-md p-0 font-normal transition-colors aria-selected:opacity-100',
                ),
                range_start:
                    'bg-primary/15 rounded-l-md [&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground',
                range_end:
                    'bg-primary/15 rounded-r-md [&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground',
                range_middle:
                    'bg-primary/15 rounded-none [&>button]:bg-transparent [&>button]:text-foreground [&>button]:hover:bg-primary/20',
                selected:
                    '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground',
                today: '[&>button]:bg-accent [&>button]:text-accent-foreground [&>button]:font-semibold',
                outside:
                    'opacity-45 [&>button]:text-muted-foreground',
                disabled: 'opacity-40 [&>button]:cursor-not-allowed',
                hidden: 'invisible',
                ...classNames,
            }}
            components={{
                Chevron: ({ orientation }) => {
                    const Icon = orientation === 'left' ? ChevronLeftIcon : ChevronRightIcon;
                    return <Icon className="size-4" />;
                },
            }}
            {...props}
        />
    );
}

Calendar.displayName = 'Calendar';

export { Calendar };
