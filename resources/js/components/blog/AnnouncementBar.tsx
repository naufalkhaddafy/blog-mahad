import { Container } from '@/components/Container';
import {
    formatScheduleDate,
    getScheduleHighlightState,
    getScheduleTypeLabel,
    resolveStartEndUtc,
    sortSchedulesWithHighlight,
    type PublicScheduleItem,
} from '@/lib/calendarReminder';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, Megaphone, X } from 'lucide-react';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';

interface SiteSettingsProps {
    announcement_enabled?: string;
    announcement_text?: string;
    announcement_url?: string;
}

interface BroadcastItem {
    key: string;
    badge?: string;
    badgeClass?: string;
    text: string;
    href: string | null;
}

// Dismiss state resets on every full page refresh
export function AnnouncementBar() {
    const { site_settings, broadcast_schedules } = usePage<{
        site_settings?: SiteSettingsProps;
        broadcast_schedules?: PublicScheduleItem[];
    }>().props;

    const enabled = site_settings?.announcement_enabled === '1';
    const text = (site_settings?.announcement_text ?? '').trim();
    const url = (site_settings?.announcement_url ?? '').trim();

    const [dismissed, setDismissed] = useState(false);
    const [overflows, setOverflows] = useState(false);
    const [durationSec, setDurationSec] = useState(18);
    const [repeatCount, setRepeatCount] = useState(1);
    const [nowMs] = useState<number>(() => Date.now());

    const containerRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLSpanElement>(null);

    const items = useMemo<BroadcastItem[]>(() => {
        const list: BroadcastItem[] = [];

        if (enabled && text) {
            list.push({
                key: `ann-${text}`,
                badge: 'Info',
                badgeClass: 'bg-gold/20 text-gold border-gold/40',
                text,
                href: url || null,
            });
        }

        const schedules = Array.isArray(broadcast_schedules) ? broadcast_schedules : [];
        const sortedUpcoming = sortSchedulesWithHighlight(schedules, nowMs).filter(
            (sch) => getScheduleHighlightState(sch, nowMs) !== 'past',
        );

        for (const sch of sortedUpcoming.slice(0, 3)) {
            const { start, end } = resolveStartEndUtc(sch, nowMs);
            const ongoing = start.getTime() <= nowMs && nowMs < end.getTime();
            const typeLabel = getScheduleTypeLabel(sch.type);
            const badge = ongoing
                ? `Live ${typeLabel}`
                : sch.type === 'rutin'
                  ? 'Kajian'
                  : typeLabel;
            const badgeClass = ongoing
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                : sch.type === 'dauroh'
                  ? 'bg-violet-500/25 text-violet-100 border-violet-300/50'
                  : sch.type === 'spesial'
                    ? 'bg-amber-500/25 text-amber-100 border-amber-300/50'
                    : 'bg-white/10 text-brand-deep-foreground border-white/25';

            const parts = [
                sch.title,
                formatScheduleDate(sch) + (sch.start_time ? ` (${sch.start_time} WITA)` : ''),
                sch.location ? sch.location : '',
            ].filter(Boolean);

            list.push({
                key: `sch-${sch.id}`,
                badge,
                badgeClass,
                text: parts.join(' • '),
                href: '/jadwal-kajian',
            });
        }

        return list;
    }, [enabled, text, url, broadcast_schedules, nowMs]);

    const signature = items.map((i) => `${i.key}:${i.text}`).join('|');

    // Reset dismiss state whenever announcement content changes
    useEffect(() => {
        setDismissed(false);
    }, [signature]);

    const forceMarquee = items.length > 1;

    useEffect(() => {
        if (items.length === 0 || dismissed) return;

        const checkOverflow = () => {
            const wrap = containerRef.current;
            const probe = measureRef.current;
            if (!wrap || !probe) return;
            const probeW = Math.max(1, probe.scrollWidth);
            const shouldScroll = forceMarquee || probeW > wrap.clientWidth - 4;
            setOverflows(shouldScroll);
            if (shouldScroll) {
                const reps = Math.max(1, Math.ceil(wrap.clientWidth / probeW));
                setRepeatCount(reps);
                // ~55px/s comfortable reading speed across one half-track
                setDurationSec(Math.max(14, Math.round((probeW * reps) / 55)));
            }
        };

        checkOverflow();

        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', checkOverflow);
            return () => window.removeEventListener('resize', checkOverflow);
        }

        const observer = new ResizeObserver(checkOverflow);
        if (containerRef.current) observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [items.length, signature, forceMarquee, dismissed]);

    if (items.length === 0 || dismissed) {
        return null;
    }

    const renderItem = (item: BroadcastItem, keyPrefix: string) => {
        const isExternal = Boolean(item.href && /^https?:\/\//i.test(item.href));
        const content = (
            <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium leading-snug sm:text-[13px]">
                {item.badge && (
                    <span
                        className={cn(
                            'inline-flex shrink-0 items-center rounded-full border px-1.5 py-px text-[9px] font-bold uppercase tracking-wider',
                            item.badgeClass,
                        )}
                    >
                        {item.badge}
                    </span>
                )}
                <span>{item.text}</span>
                {item.href && <ArrowRight className="text-gold size-3.5 shrink-0" />}
            </span>
        );

        const cls = 'hover:text-gold inline-flex items-center transition-colors';
        if (!item.href) return <span key={`${keyPrefix}-${item.key}`} className={cls}>{content}</span>;
        if (isExternal) {
            return (
                <a
                    key={`${keyPrefix}-${item.key}`}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cls}
                >
                    {content}
                </a>
            );
        }
        return (
            <Link key={`${keyPrefix}-${item.key}`} href={item.href} className={cls}>
                {content}
            </Link>
        );
    };

    const renderSequence = (keyPrefix: string, addEndGap: boolean) => (
        <span className={cn('inline-flex items-center whitespace-nowrap', addEndGap && items.length === 1 && 'pr-12')}>
            {items.map((item, idx) => (
                <span key={`${keyPrefix}-wrap-${item.key}`} className="inline-flex items-center">
                    {idx > 0 && (
                        <span className="text-gold/60 mx-5 text-[10px]" aria-hidden="true">
                            ◆
                        </span>
                    )}
                    {renderItem(item, keyPrefix)}
                    {addEndGap && idx === items.length - 1 && items.length > 1 && (
                        <span className="text-gold/60 mx-5 text-[10px]" aria-hidden="true">
                            ◆
                        </span>
                    )}
                </span>
            ))}
        </span>
    );

    return (
        <div className="bg-brand-deep text-brand-deep-foreground border-gold/30 w-full overflow-x-clip border-b">
            <Container className="flex max-w-7xl items-center gap-2.5 py-2">
                <Megaphone className="text-gold size-3.5 shrink-0" aria-hidden="true" />

                <div
                    ref={containerRef}
                    className="kis-marquee-wrap relative min-w-0 flex-1 overflow-hidden"
                    style={
                        overflows
                            ? {
                                  maskImage:
                                      'linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent)',
                                  WebkitMaskImage:
                                      'linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent)',
                              }
                            : undefined
                    }
                >
                    {/* Hidden single-line probe to detect overflow & compute marquee speed */}
                    <span
                        ref={measureRef}
                        aria-hidden="true"
                        className="pointer-events-none invisible absolute -top-96 left-0 inline-flex w-max items-center whitespace-nowrap text-xs font-medium sm:text-[13px]"
                    >
                        {renderSequence('probe', true)}
                    </span>

                    {overflows ? (
                        <div
                            className="kis-marquee-track"
                            style={{ '--kis-marquee-duration': `${durationSec}s` } as CSSProperties}
                        >
                            {Array.from({ length: repeatCount }).map((_, i) => (
                                <span key={`half-a-${i}`} className="inline-flex items-center">
                                    {renderSequence(`a${i}`, true)}
                                </span>
                            ))}
                            {Array.from({ length: repeatCount }).map((_, i) => (
                                <span key={`half-b-${i}`} className="inline-flex items-center">
                                    {renderSequence(`b${i}`, true)}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center">
                            {renderSequence('single', false)}
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    aria-label="Tutup pengumuman"
                    className="text-brand-deep-foreground/70 hover:text-gold inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                >
                    <X className="size-3.5" />
                </button>
            </Container>
        </div>
    );
}
