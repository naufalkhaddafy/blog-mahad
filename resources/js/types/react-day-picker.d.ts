declare module 'react-day-picker' {
    import type * as React from 'react';

    export type DateRange = {
        from: Date | undefined;
        to?: Date | undefined;
    };

    export interface ChevronProps {
        className?: string;
        size?: number;
        disabled?: boolean;
        orientation?: 'up' | 'down' | 'left' | 'right';
    }

    export interface DayPickerProps {
        mode?: 'single' | 'multiple' | 'range' | string;
        selected?: Date | Date[] | DateRange | undefined;
        onSelect?: (...args: any[]) => void;
        defaultMonth?: Date;
        month?: Date;
        onMonthChange?: (month: Date) => void;
        numberOfMonths?: number;
        showOutsideDays?: boolean;
        initialFocus?: boolean;
        locale?: unknown;
        className?: string;
        classNames?: Record<string, string>;
        components?: {
            Chevron?: React.ComponentType<ChevronProps>;
            [key: string]: React.ComponentType<any> | undefined;
        };
        disabled?: unknown;
        [key: string]: unknown;
    }

    export const DayPicker: React.FC<DayPickerProps>;
}
