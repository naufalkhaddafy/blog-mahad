import { SectionHeading } from '@/components/blog/GoldDivider';
import { ScheduleDetailDialog } from '@/components/blog/ScheduleDetailDialog';
import { Container } from '@/components/Container';
import {
    findNearestUpcomingSchedule,
    formatCountdownParts,
    formatScheduleDate,
    getGoogleCalendarUrl,
    getScheduleHighlightState,
    getScheduleTypeBadgeClass,
    getScheduleTypeLabel,
    sortSchedulesWithHighlight,
    type PublicScheduleItem,
} from '@/lib/calendarReminder';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarPlus,
    Clock,
    Eye,
    MapPin,
    UserRound,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export function ScheduleTableSection({ schedules = [] }: { schedules: PublicScheduleItem[] }) {
    const [selected, setSelected] = useState<PublicScheduleItem | null>(null);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());

    useEffect(() => {
        if (schedules.length === 0) return;
        const id = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [schedules.length]);

    const nearest = useMemo(
        () => findNearestUpcomingSchedule(schedules, nowMs),
        [schedules, nowMs],
    );

    const sortedSchedules = useMemo(
        () => sortSchedulesWithHighlight(schedules, nowMs),
        [schedules, nowMs],
    );

    const tableSchedules = useMemo(
        () => sortedSchedules.filter((sch) => sch.id !== nearest?.item.id),
        [sortedSchedules, nearest],
    );

    if (schedules.length === 0) {
        return null;
    }

    const countdown = nearest ? formatCountdownParts(nearest.diffMs) : null;
    const pad2 = (n: number) => String(n).padStart(2, '0');

    return (
        <section id="jadwal-kajian" className="border-border/70 border-t py-10 lg:py-14">
            <Container className="max-w-7xl">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <SectionHeading
                        kicker="Agenda & Dauroh"
                        title="Jadwal Kajian Terdekat"
                        subtitle="Klik baris kajian untuk melihat detail, poster, atau menyimpan pengingat ke kalender."
                    />
                    <Link
                        href="/jadwal-kajian"
                        className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                    >
                        Semua Jadwal <ArrowRight className="size-4" />
                    </Link>
                </div>

                {/* Live Countdown Banner to Nearest Upcoming Kajian */}
                {nearest && countdown && (
                    <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelected(nearest.item)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelected(nearest.item);
                            }
                        }}
                        className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground border-gold/40 mt-6 flex w-full cursor-pointer flex-col items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-opacity hover:opacity-95 lg:flex-row lg:items-center sm:p-5"
                    >
                        <div className="w-full min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="bg-gold text-gold-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                                    <Clock className="size-3" />
                                    {nearest.ongoing ? 'Sedang Berlangsung' : 'Kajian Terdekat'}
                                </span>
                                {nearest.item.type !== 'rutin' && (
                                    <span
                                        className={cn(
                                            'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                                            nearest.item.type === 'dauroh'
                                                ? 'border-violet-300/60 bg-violet-500/25 text-violet-100'
                                                : 'border-amber-300/60 bg-amber-500/25 text-amber-100',
                                        )}
                                    >
                                        {getScheduleTypeLabel(nearest.item.type)}
                                    </span>
                                )}
                                <span className="text-brand-deep-foreground/75 text-xs">
                                    {formatScheduleDate(nearest.item)}
                                    {nearest.item.start_time ? ` • ${nearest.item.start_time} WITA` : ''}
                                </span>
                            </div>
                            <p className="font-heading truncate text-base font-bold sm:text-lg">
                                {nearest.item.title}
                            </p>
                            {nearest.item.location && (
                                <p className="text-brand-deep-foreground/75 flex items-center gap-1.5 truncate text-xs">
                                    <MapPin className="text-gold size-3.5 shrink-0" />
                                    <span className="truncate">{nearest.item.location}</span>
                                </p>
                            )}
                        </div>

                        <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:w-auto lg:flex-col lg:items-end lg:gap-2.5">
                            {!nearest.ongoing && (
                                <div className="flex shrink-0 items-center gap-2 tabular-nums">
                                    {[
                                        { val: pad2(countdown.days), lbl: 'Hari' },
                                        { val: pad2(countdown.hours), lbl: 'Jam' },
                                        { val: pad2(countdown.minutes), lbl: 'Mnt' },
                                        { val: pad2(countdown.seconds), lbl: 'Dtk' },
                                    ].map((unit) => (
                                        <div
                                            key={unit.lbl}
                                            className="border-gold/35 bg-black/25 min-w-[46px] rounded-xl border px-2 py-1.5 text-center backdrop-blur-xs sm:min-w-[54px]"
                                        >
                                            <p className="text-gold text-base font-bold leading-none sm:text-xl">
                                                {unit.val}
                                            </p>
                                            <p className="text-brand-deep-foreground/70 mt-0.5 text-[9px] uppercase tracking-wider">
                                                {unit.lbl}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div
                                className="flex flex-nowrap items-center gap-2"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button
                                    type="button"
                                    onClick={() => setSelected(nearest.item)}
                                    className="border-gold/40 bg-black/20 text-brand-deep-foreground hover:border-gold hover:text-gold inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                                >
                                    <Eye className="size-3.5 shrink-0" /> Detail
                                </button>
                                <a
                                    href={getGoogleCalendarUrl(nearest.item)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Simpan ke Google Calendar"
                                    className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
                                >
                                    <CalendarPlus className="size-3.5 shrink-0" /> Kalender
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {/* Responsive Schedule List (Mobile) + Table (Desktop) — Zero X-scroll */}
                {tableSchedules.length > 0 && (
                <div className="border-border bg-card mt-5 overflow-hidden rounded-2xl border">
                    {/* Mobile Stacked List */}
                    <div className="divide-border/70 divide-y md:hidden">
                        {tableSchedules.map((sch) => {
                            const highlight = getScheduleHighlightState(sch, nowMs);
                            const isHighlighted = highlight === 'upcoming' || highlight === 'ongoing';
                            const isPast = highlight === 'past';
                            return (
                                <div
                                    key={sch.id}
                                    onClick={() => setSelected(sch)}
                                    className={cn(
                                        'cursor-pointer space-y-2.5 p-4 transition-colors',
                                        isHighlighted && sch.type === 'dauroh' &&
                                            'bg-violet-500/[0.07] hover:bg-violet-500/[0.12] dark:bg-violet-500/[0.12] dark:hover:bg-violet-500/[0.18] shadow-[inset_3px_0_0_#8b5cf6]',
                                        isHighlighted && sch.type === 'spesial' &&
                                            'bg-amber-500/[0.08] hover:bg-amber-500/[0.13] dark:bg-amber-500/[0.12] dark:hover:bg-amber-500/[0.18] shadow-[inset_3px_0_0_#f59e0b]',
                                        !isHighlighted && !isPast && 'hover:bg-secondary/40',
                                        isPast && 'opacity-65 hover:bg-secondary/30',
                                    )}
                                >
                                    <p className="font-heading text-foreground text-[15px] font-bold leading-snug">
                                        {sch.title}
                                    </p>

                                    <div className="space-y-1 text-xs">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="text-foreground font-semibold">
                                                {formatScheduleDate(sch)}
                                            </span>
                                            <span
                                                className={cn(
                                                    'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                                                    getScheduleTypeBadgeClass(sch.type),
                                                )}
                                            >
                                                {getScheduleTypeLabel(sch.type)}
                                            </span>
                                            {highlight === 'ongoing' && (
                                                <span className="inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                                    Berlangsung
                                                </span>
                                            )}
                                            {highlight === 'upcoming' && (
                                                <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                    Akan Datang
                                                </span>
                                            )}
                                            {isPast && (
                                                <span className="bg-muted text-muted-foreground inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                                                    Selesai
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-muted-foreground inline-flex items-center gap-1">
                                            <Clock className="size-3 shrink-0" />
                                            <span>
                                                {sch.start_time || '?'} – {sch.end_time || 'Selesai'} WITA
                                            </span>
                                        </p>
                                    </div>

                                    {(sch.speaker || sch.location) && (
                                        <div className="space-y-1 text-xs">
                                            {sch.speaker && (
                                                <p className="text-foreground/90 flex items-start gap-1.5 font-medium">
                                                    <UserRound className="text-gold mt-0.5 size-3.5 shrink-0" />
                                                    <span className="min-w-0 break-words">{sch.speaker}</span>
                                                </p>
                                            )}
                                            {sch.location && (
                                                <p className="text-muted-foreground flex items-start gap-1.5">
                                                    <MapPin className="mt-0.5 size-3.5 shrink-0" />
                                                    <span className="min-w-0 break-words">{sch.location}</span>
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    <div
                                        className="flex items-center gap-2 pt-1"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setSelected(sch)}
                                            className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                                        >
                                            <Eye className="size-3.5" /> Detail
                                        </button>
                                        <a
                                            href={getGoogleCalendarUrl(sch)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Simpan ke Google Calendar"
                                            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
                                        >
                                            <CalendarPlus className="size-3.5" /> Kalender
                                        </a>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-secondary/70 text-muted-foreground border-border border-b text-[11px] font-semibold uppercase tracking-wider">
                                <tr>
                                    <th className="px-4 py-3 sm:px-5">Judul Kajian</th>
                                    <th className="px-4 py-3">Waktu (WITA)</th>
                                    <th className="px-4 py-3">Pemateri &amp; Lokasi</th>
                                    <th className="px-4 py-3 text-right sm:px-5">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-border/70 divide-y">
                                {tableSchedules.map((sch) => {
                                    const highlight = getScheduleHighlightState(sch, nowMs);
                                    const isHighlighted = highlight === 'upcoming' || highlight === 'ongoing';
                                    const isPast = highlight === 'past';
                                    return (
                                        <tr
                                            key={sch.id}
                                            onClick={() => setSelected(sch)}
                                            className={cn(
                                                'cursor-pointer transition-colors',
                                                isHighlighted && sch.type === 'dauroh' &&
                                                    'bg-violet-500/[0.07] hover:bg-violet-500/[0.12] dark:bg-violet-500/[0.12] dark:hover:bg-violet-500/[0.18] shadow-[inset_3px_0_0_#8b5cf6]',
                                                isHighlighted && sch.type === 'spesial' &&
                                                    'bg-amber-500/[0.08] hover:bg-amber-500/[0.13] dark:bg-amber-500/[0.12] dark:hover:bg-amber-500/[0.18] shadow-[inset_3px_0_0_#f59e0b]',
                                                !isHighlighted && !isPast && 'hover:bg-secondary/40',
                                                isPast && 'opacity-65 hover:bg-secondary/30',
                                            )}
                                        >
                                            <td className="px-4 py-3.5 sm:px-5">
                                                <p className="font-heading text-foreground line-clamp-2 text-sm font-bold leading-snug sm:text-[15px]">
                                                    {sch.title}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <p className="text-foreground font-semibold">
                                                        {formatScheduleDate(sch)}
                                                    </p>
                                                    <span
                                                        className={cn(
                                                            'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                                                            getScheduleTypeBadgeClass(sch.type),
                                                        )}
                                                    >
                                                        {getScheduleTypeLabel(sch.type)}
                                                    </span>
                                                    {highlight === 'ongoing' && (
                                                        <span className="inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                                            Berlangsung
                                                        </span>
                                                    )}
                                                    {highlight === 'upcoming' && (
                                                        <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                            Akan Datang
                                                        </span>
                                                    )}
                                                    {isPast && (
                                                        <span className="bg-muted text-muted-foreground inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                                                            Selesai
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-muted-foreground mt-0.5 inline-flex items-center gap-1">
                                                    <Clock className="size-3" />
                                                    {sch.start_time || '?'} – {sch.end_time || 'Selesai'} WITA
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                {sch.speaker && (
                                                    <p className="text-foreground/90 flex items-center gap-1.5 font-medium">
                                                        <UserRound className="text-gold size-3.5 shrink-0" />
                                                        <span className="max-w-[200px] truncate">{sch.speaker}</span>
                                                    </p>
                                                )}
                                                {sch.location && (
                                                    <p className="text-muted-foreground mt-0.5 flex items-center gap-1.5">
                                                        <MapPin className="size-3.5 shrink-0" />
                                                        <span className="max-w-[200px] truncate">{sch.location}</span>
                                                    </p>
                                                )}
                                            </td>
                                            <td
                                                className="whitespace-nowrap px-4 py-3.5 text-right sm:px-5"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelected(sch)}
                                                        className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors"
                                                    >
                                                        <Eye className="size-3.5" /> Detail
                                                    </button>
                                                    <a
                                                        href={getGoogleCalendarUrl(sch)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="Simpan ke Google Calendar"
                                                        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center rounded-lg p-1.5 transition-colors"
                                                    >
                                                        <CalendarPlus className="size-3.5" />
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}
            </Container>

            <ScheduleDetailDialog
                schedule={selected}
                onOpenChange={(open) => {
                    if (!open) setSelected(null);
                }}
            />
        </section>
    );
}
