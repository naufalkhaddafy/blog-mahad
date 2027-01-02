import { GoldDivider } from '@/components/blog/GoldDivider';
import { ScheduleDetailDialog } from '@/components/blog/ScheduleDetailDialog';
import { Container } from '@/components/Container';
import BlogLayout from '@/layouts/BlogLayout';
import {
    formatScheduleDate,
    getGoogleCalendarUrl,
    getIcsUrl,
    getScheduleHighlightState,
    getScheduleImageUrl,
    getScheduleTypeBadgeClass,
    getScheduleTypeLabel,
    sortSchedulesWithHighlight,
    type PublicScheduleItem,
} from '@/lib/calendarReminder';
import { cn } from '@/lib/utils';
import { Head } from '@inertiajs/react';
import {
    BookOpen,
    CalendarDays,
    CalendarPlus,
    Clock,
    Download,
    ExternalLink,
    Eye,
    Image as ImageIcon,
    MapPin,
    UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';

interface SchedulesPageProps {
    schedules: PublicScheduleItem[];
    meta?: {
        title?: string;
        description?: string;
        url?: string;
        image?: string;
    };
}

export default function PublicSchedules({ schedules = [], meta }: SchedulesPageProps) {
    const [activeType, setActiveType] = useState<'all' | 'rutin' | 'spesial' | 'dauroh'>('all');
    const [selected, setSelected] = useState<PublicScheduleItem | null>(null);
    const [nowMs] = useState<number>(() => Date.now());

    const counts = useMemo(
        () => ({
            all: schedules.length,
            rutin: schedules.filter((s) => s.type === 'rutin').length,
            spesial: schedules.filter((s) => s.type === 'spesial').length,
            dauroh: schedules.filter((s) => s.type === 'dauroh').length,
        }),
        [schedules],
    );

    const visible = useMemo(
        () =>
            sortSchedulesWithHighlight(
                schedules.filter((s) => activeType === 'all' || s.type === activeType),
                nowMs,
            ),
        [schedules, activeType, nowMs],
    );

    const tabs: Array<{ key: 'all' | 'rutin' | 'spesial' | 'dauroh'; label: string }> = [
        { key: 'all', label: 'Semua' },
        { key: 'dauroh', label: 'Dauroh' },
        { key: 'spesial', label: 'Spesial' },
        { key: 'rutin', label: 'Rutin' },
    ];

    return (
        <>
            <Head title={meta?.title || 'Jadwal Kajian & Dauroh'}>
                <meta head-key="description" name="description" content={meta?.description || ''} />
            </Head>

            {/* Hero */}
            <section className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground border-gold/25 border-b py-12 sm:py-16">
                <Container className="max-w-6xl">
                    <div className="max-w-2xl">
                        <p className="text-gold text-[11px] font-semibold tracking-[0.22em] uppercase">
                            Agenda Dakwah
                        </p>
                        <h1 className="font-heading mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                            Jadwal Kajian &amp; Dauroh
                        </h1>
                        <GoldDivider tone="brand" className="my-4 w-32" />
                        <p className="text-brand-deep-foreground/80 text-sm leading-relaxed sm:text-base">
                            Klik jadwal untuk melihat detail lengkap, poster (lihat &amp; unduh), serta simpan
                            langsung ke kalender sebagai pengingat 30 menit sebelumnya.
                        </p>
                    </div>
                </Container>
            </section>

            {/* Filters + Grid */}
            <section className="py-10 sm:py-14">
                <Container className="max-w-6xl">
                    <div className="flex flex-wrap items-center gap-2">
                        {tabs.map((tab) => {
                            const active = activeType === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveType(tab.key)}
                                    className={cn(
                                        'inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm',
                                        active
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                                    )}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={cn(
                                            'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                                            active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {counts[tab.key]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {visible.length === 0 ? (
                        <div className="border-border bg-card mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center">
                            <CalendarDays className="text-muted-foreground/35 size-10" />
                            <h2 className="font-heading mt-3 text-lg font-semibold">
                                Belum ada jadwal kajian untuk kategori ini
                            </h2>
                            <p className="text-muted-foreground mt-1 text-sm">
                                Silakan cek kembali secara berkala atau pilih kategori jadwal lainnya.
                            </p>
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {visible.map((item) => {
                                const imgUrl = getScheduleImageUrl(item);
                                const highlight = getScheduleHighlightState(item, nowMs);
                                const isHighlighted = highlight === 'upcoming' || highlight === 'ongoing';
                                const isPast = highlight === 'past';
                                return (
                                    <article
                                        key={item.id}
                                        onClick={() => setSelected(item)}
                                        className={cn(
                                            'flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border transition-colors',
                                            isHighlighted && item.type === 'dauroh' &&
                                                'border-violet-500/60 bg-violet-500/[0.05] ring-1 ring-violet-500/25 hover:border-violet-500 dark:bg-violet-500/[0.09]',
                                            isHighlighted && item.type === 'spesial' &&
                                                'border-amber-500/60 bg-amber-500/[0.06] ring-1 ring-amber-500/25 hover:border-amber-500 dark:bg-amber-500/[0.09]',
                                            !isHighlighted && !isPast && 'border-border bg-card hover:border-primary/45',
                                            isPast && 'border-border bg-card opacity-70 hover:border-primary/30',
                                        )}
                                    >
                                        {imgUrl && (
                                            <div className="bg-secondary relative aspect-[16/9] w-full overflow-hidden border-b border-border/60">
                                                <img
                                                    src={imgUrl}
                                                    alt={item.title}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                                                />
                                            </div>
                                        )}

                                        <div className="flex flex-1 flex-col p-5 sm:p-6">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                        className={cn(
                                                            'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase',
                                                            getScheduleTypeBadgeClass(item.type),
                                                        )}
                                                    >
                                                        {getScheduleTypeLabel(item.type)}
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
                                                {imgUrl ? (
                                                    <span className="text-muted-foreground inline-flex items-center gap-1 text-[11px]">
                                                        <ImageIcon className="size-3" /> Poster
                                                    </span>
                                                ) : item.type === 'rutin' ? (
                                                    <span className="text-muted-foreground text-[11px]">Mingguan</span>
                                                ) : null}
                                            </div>

                                            <h2 className="font-heading text-foreground mt-3.5 text-lg font-bold leading-snug">
                                                {item.title}
                                            </h2>

                                            <div className="text-muted-foreground mt-3 space-y-1.5 text-xs sm:text-sm">
                                                {item.speaker && (
                                                    <p className="flex items-center gap-2">
                                                        <UserRound className="text-gold size-4 shrink-0" />
                                                        <span className="text-foreground/90 font-medium">{item.speaker}</span>
                                                    </p>
                                                )}
                                                {item.kitab && (
                                                    <p className="flex items-center gap-2">
                                                        <BookOpen className="text-primary size-4 shrink-0" />
                                                        <span>{item.kitab}</span>
                                                    </p>
                                                )}
                                            </div>

                                            <div className="bg-secondary/60 border-border/80 mt-4 space-y-1.5 rounded-xl border p-3.5 text-xs sm:text-[13px]">
                                                <p className="flex items-center gap-2 font-semibold">
                                                    <CalendarDays className="text-primary size-4 shrink-0" />
                                                    <span>{formatScheduleDate(item)}</span>
                                                </p>
                                                {(item.start_time || item.end_time) && (
                                                    <p className="text-muted-foreground flex items-center gap-2">
                                                        <Clock className="size-4 shrink-0" />
                                                        <span>
                                                            {item.start_time || '?'} – {item.end_time || 'Selesai'} WITA
                                                        </span>
                                                    </p>
                                                )}
                                                {item.location && (
                                                    <p className="text-muted-foreground flex items-start gap-2">
                                                        <MapPin className="mt-0.5 size-4 shrink-0" />
                                                        <span className="min-w-0 flex-1 break-words">{item.location}</span>
                                                    </p>
                                                )}
                                                {item.maps_url && (
                                                    <a
                                                        href={item.maps_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="text-primary inline-flex items-center gap-1 pt-1 text-xs font-semibold hover:underline"
                                                    >
                                                        Buka Google Maps <ExternalLink className="size-3" />
                                                    </a>
                                                )}
                                            </div>

                                            {item.notes && (
                                                <p className="text-muted-foreground mt-3 line-clamp-2 text-xs leading-relaxed">
                                                    {item.notes}
                                                </p>
                                            )}

                                            {/* Calendar reminder actions */}
                                            <div
                                                className="border-border/70 mt-auto flex flex-wrap items-center gap-2 border-t pt-4"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setSelected(item)}
                                                    className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors"
                                                >
                                                    <Eye className="size-3.5" /> Detail
                                                </button>
                                                <a
                                                    href={getGoogleCalendarUrl(item)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
                                                >
                                                    <CalendarPlus className="size-3.5" />
                                                    Google Calendar
                                                </a>
                                                <a
                                                    href={getIcsUrl(item)}
                                                    className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors"
                                                    title="Unduh file .ics (Apple Calendar / Android / Outlook) dengan pengingat 30 menit"
                                                >
                                                    <Download className="size-3.5" />
                                                    .ICS
                                                </a>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </Container>
            </section>

            <ScheduleDetailDialog
                schedule={selected}
                onOpenChange={(open) => {
                    if (!open) setSelected(null);
                }}
            />
        </>
    );
}

PublicSchedules.layout = (page: React.ReactNode) => (
    <BlogLayout
        children={page}
        breadcrumbs={[
            { title: 'Beranda', href: '/' },
            { title: 'Jadwal Kajian', href: '/jadwal-kajian' },
        ]}
    />
);
