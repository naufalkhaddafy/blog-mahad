import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { endOfMonth, format, startOfMonth, subDays } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarIcon, XIcon } from 'lucide-react';
import * as React from 'react';
import { type DateRange } from 'react-day-picker';

interface DateRangePickerProps {
    value?: DateRange;
    onChange?: (range: DateRange | undefined) => void;
    placeholder?: string;
    className?: string;
    align?: 'start' | 'center' | 'end';
}

const isValidDate = (date: unknown): date is Date => date instanceof Date && !isNaN(date.getTime());

const PRESETS = [
    {
        label: 'Hari ini',
        getRange: (): DateRange => {
            const today = new Date();
            return { from: today, to: today };
        },
    },
    {
        label: '7 hari terakhir',
        getRange: (): DateRange => {
            const today = new Date();
            return { from: subDays(today, 6), to: today };
        },
    },
    {
        label: '30 hari terakhir',
        getRange: (): DateRange => {
            const today = new Date();
            return { from: subDays(today, 29), to: today };
        },
    },
    {
        label: 'Bulan ini',
        getRange: (): DateRange => {
            const today = new Date();
            return { from: startOfMonth(today), to: endOfMonth(today) };
        },
    },
];

export function DateRangePicker({
    value,
    onChange,
    placeholder = 'Pilih tanggal',
    className,
    align = 'end',
}: DateRangePickerProps) {
    const [open, setOpen] = React.useState(false);
    const [draft, setDraft] = React.useState<DateRange | undefined>(value);

    // Sync local draft whenever popover opens or external value changes while closed
    React.useEffect(() => {
        if (open) {
            setDraft(value);
        }
    }, [open, value]);

    const handleClearTrigger = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setDraft(undefined);
        onChange?.(undefined);
    };

    const handleApply = () => {
        if (draft?.from && !draft.to) {
            onChange?.({ from: draft.from, to: draft.from });
        } else {
            onChange?.(draft);
        }
        setOpen(false);
    };

    const handleResetDraft = () => {
        setDraft(undefined);
        onChange?.(undefined);
        setOpen(false);
    };

    const handlePreset = (getRange: () => DateRange) => {
        const range = getRange();
        setDraft(range);
        onChange?.(range);
        setOpen(false);
    };

    const formatRangeText = (range?: DateRange) => {
        if (!range?.from || !isValidDate(range.from)) return null;
        const fromStr = format(range.from, 'dd MMM yyyy', { locale: idLocale });
        if (range.to && isValidDate(range.to)) {
            const toStr = format(range.to, 'dd MMM yyyy', { locale: idLocale });
            if (fromStr === toStr) return fromStr;
            return `${fromStr} – ${toStr}`;
        }
        return fromStr;
    };

    const triggerLabel = formatRangeText(value);
    const draftLabel = formatRangeText(draft);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    className={cn(
                        'h-9 w-full min-w-0 justify-start text-left font-normal',
                        !triggerLabel && 'text-muted-foreground',
                        className,
                    )}
                >
                    <CalendarIcon className="mr-2 size-4 shrink-0" />
                    <span className="truncate">{triggerLabel || placeholder}</span>
                    {triggerLabel && (
                        <span
                            role="button"
                            tabIndex={0}
                            aria-label="Hapus filter tanggal"
                            onPointerDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                            }}
                            onClick={handleClearTrigger}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    setDraft(undefined);
                                    onChange?.(undefined);
                                }
                            }}
                            className="ml-auto inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm opacity-60 hover:bg-muted hover:opacity-100"
                        >
                            <XIcon className="size-3.5" />
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto max-w-[calc(100vw-2rem)] overflow-x-auto p-0" align={align}>
                <div className="flex flex-col sm:flex-row">
                    {/* Quick presets */}
                    <div className="border-border flex flex-row gap-1 overflow-x-auto border-b p-2 sm:w-36 sm:flex-col sm:border-r sm:border-b-0">
                        <p className="text-muted-foreground hidden px-2 py-1 text-[10px] font-semibold tracking-wider uppercase sm:block">
                            Cepat
                        </p>
                        {PRESETS.map((preset) => (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() => handlePreset(preset.getRange)}
                                className="hover:bg-accent hover:text-accent-foreground shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors"
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>

                    {/* Calendar */}
                    <div>
                        <Calendar
                            autoFocus
                            mode="range"
                            locale={idLocale}
                            defaultMonth={
                                isValidDate(draft?.from)
                                    ? draft.from
                                    : isValidDate(value?.from)
                                      ? value.from
                                      : new Date()
                            }
                            selected={draft}
                            onSelect={setDraft}
                            numberOfMonths={2}
                        />

                        {/* Footer: preview + reset + apply */}
                        <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2.5">
                            <span className="text-muted-foreground text-xs">
                                {draftLabel || 'Pilih tanggal mulai & selesai'}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 text-xs"
                                    onClick={handleResetDraft}
                                >
                                    Reset
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    className="h-8 text-xs"
                                    disabled={!draft?.from}
                                    onClick={handleApply}
                                >
                                    Terapkan
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
