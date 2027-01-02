export interface PublicScheduleItem {
    id: number;
    title: string;
    speaker: string | null;
    kitab: string | null;
    type: 'rutin' | 'spesial' | 'dauroh';
    day_of_week: string | null;
    schedule_date: string | null;
    start_time: string | null;
    end_time: string | null;
    location: string | null;
    maps_url: string | null;
    image?: string | null;
    image_url?: string | null;
    notes: string | null;
}

const DAY_TO_JS: Record<string, number> = {
    Ahad: 0,
    Minggu: 0,
    Senin: 1,
    Selasa: 2,
    Rabu: 3,
    Kamis: 4,
    Jumat: 5,
    Sabtu: 6,
};

const DAY_TO_RRULE: Record<string, string> = {
    Ahad: 'SU',
    Minggu: 'SU',
    Senin: 'MO',
    Selasa: 'TU',
    Rabu: 'WE',
    Kamis: 'TH',
    Jumat: 'FR',
    Sabtu: 'SA',
};

const parseHourMinute = (value: string | null, fallbackH: number, fallbackM: number) => {
    if (!value) return { h: fallbackH, m: fallbackM };
    const match = value.match(/(\d{1,2})[:.](\d{2})/);
    if (!match) return { h: fallbackH, m: fallbackM };
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    return { h, m };
};

const pad2 = (n: number) => String(n).padStart(2, '0');

const toGCalUtc = (date: Date) =>
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}00Z`;

export const getScheduleImageUrl = (item: Pick<PublicScheduleItem, 'image' | 'image_url'>): string | null => {
    const raw = item.image || item.image_url;
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.startsWith('/')) return raw;
    return `/storage/${raw}`;
};

export const resolveStartEndUtc = (
    item: PublicScheduleItem,
    nowMs: number = Date.now(),
): { start: Date; end: Date } => {
    const startHM = parseHourMinute(item.start_time, 18, 30);
    const hasEnd = Boolean(item.end_time && /\d{1,2}[:.]\d{2}/.test(item.end_time));
    const endHM = hasEnd ? parseHourMinute(item.end_time, startHM.h + 1, startHM.m) : { h: startHM.h + 1, m: startHM.m + 30 };

    let year: number;
    let month: number; // 1..12
    let day: number;

    if (item.schedule_date && /^\d{4}-\d{2}-\d{2}$/.test(item.schedule_date)) {
        [year, month, day] = item.schedule_date.split('-').map(Number);
    } else {
        // Compute current date in WITA (UTC+8)
        const nowWita = new Date(nowMs + 8 * 3600 * 1000);
        const targetDow = DAY_TO_JS[item.day_of_week ?? 'Ahad'] ?? 0;
        const currentDow = nowWita.getUTCDay();
        let diff = (targetDow - currentDow + 7) % 7;
        const currentMinutes = nowWita.getUTCHours() * 60 + nowWita.getUTCMinutes();
        const endMinutes = endHM.h * 60 + endHM.m;
        const startMinutes = startHM.h * 60 + startHM.m;
        const effectiveEndMinutes = endMinutes > startMinutes ? endMinutes : startMinutes + 90;
        if (diff === 0 && currentMinutes >= effectiveEndMinutes) {
            diff = 7;
        }
        const target = new Date(nowWita.getTime() + diff * 86400 * 1000);
        year = target.getUTCFullYear();
        month = target.getUTCMonth() + 1;
        day = target.getUTCDate();
    }

    // Build UTC timestamps from WITA (UTC+8) local time
    const start = new Date(Date.UTC(year, month - 1, day, startHM.h - 8, startHM.m, 0));
    let end = new Date(Date.UTC(year, month - 1, day, endHM.h - 8, endHM.m, 0));
    if (end.getTime() <= start.getTime()) {
        end = new Date(start.getTime() + 90 * 60 * 1000);
    }

    return { start, end };
};

export type ScheduleHighlightState = 'ongoing' | 'upcoming' | 'past' | 'normal';

export const getScheduleHighlightState = (
    item: PublicScheduleItem,
    nowMs: number = Date.now(),
): ScheduleHighlightState => {
    if (item.type !== 'spesial' && item.type !== 'dauroh') {
        return 'normal';
    }
    if (!item.schedule_date || !/^\d{4}-\d{2}-\d{2}$/.test(item.schedule_date)) {
        return 'normal';
    }
    const { start, end } = resolveStartEndUtc(item, nowMs);
    if (end.getTime() <= nowMs) return 'past';
    if (start.getTime() <= nowMs) return 'ongoing';
    return 'upcoming';
};

export const sortSchedulesWithHighlight = (
    schedules: PublicScheduleItem[],
    nowMs: number = Date.now(),
): PublicScheduleItem[] => {
    return schedules
        .map((item, idx) => {
            const state = getScheduleHighlightState(item, nowMs);
            const { start, end } = resolveStartEndUtc(item, nowMs);
            const isOngoing = start.getTime() <= nowMs && nowMs < end.getTime();
            const isPriorityType = item.type === 'dauroh' || item.type === 'spesial';
            // 0: ongoing dauroh/spesial
            // 1: upcoming dauroh/spesial
            // 2: ongoing rutin/normal
            // 3: upcoming rutin/normal (sorted by nearest start time)
            // 4: past dauroh/spesial (sorted by most recent past first)
            const rank =
                state === 'ongoing'
                    ? 0
                    : state === 'upcoming'
                      ? 1
                      : state === 'past'
                        ? 4
                        : isOngoing && !isPriorityType
                          ? 2
                          : 3;
            return { item, idx, rank, startMs: start.getTime() };
        })
        .sort((a, b) => {
            if (a.rank !== b.rank) return a.rank - b.rank;
            if (a.rank === 4) {
                return b.startMs - a.startMs || a.idx - b.idx;
            }
            return a.startMs - b.startMs || a.idx - b.idx;
        })
        .map((entry) => entry.item);
};

export const findNearestUpcomingSchedule = (
    schedules: PublicScheduleItem[],
    nowMs: number = Date.now(),
): { item: PublicScheduleItem; start: Date; end: Date; diffMs: number; ongoing: boolean } | null => {
    let best: {
        item: PublicScheduleItem;
        start: Date;
        end: Date;
        diffMs: number;
        ongoing: boolean;
        priority: number;
    } | null = null;

    for (const item of schedules) {
        const { start, end } = resolveStartEndUtc(item, nowMs);
        const startMs = start.getTime();
        const endMs = end.getTime();

        if (endMs <= nowMs) {
            continue;
        }

        const ongoing = startMs <= nowMs && nowMs < endMs;
        const diffMs = ongoing ? 0 : startMs - nowMs;
        const isPriorityType = item.type === 'dauroh' || item.type === 'spesial';
        // Priority order:
        // 0: ongoing dauroh/spesial
        // 1: upcoming dauroh/spesial
        // 2: ongoing rutin
        // 3: upcoming rutin
        const priority = isPriorityType ? (ongoing ? 0 : 1) : ongoing ? 2 : 3;

        if (
            !best ||
            priority < best.priority ||
            (priority === best.priority && diffMs < best.diffMs)
        ) {
            best = { item, start, end, diffMs, ongoing, priority };
        }
    }

    if (!best) return null;
    return { item: best.item, start: best.start, end: best.end, diffMs: best.diffMs, ongoing: best.ongoing };
};

export const formatCountdownParts = (diffMs: number) => {
    const totalSec = Math.max(0, Math.floor(diffMs / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    return { days, hours, minutes, seconds };
};

export const getGoogleCalendarUrl = (item: PublicScheduleItem): string => {
    const { start, end } = resolveStartEndUtc(item);

    const detailsParts = [
        item.speaker ? `Pemateri: ${item.speaker}` : '',
        item.kitab ? `Kitab: ${item.kitab}` : '',
        item.notes ?? '',
        item.maps_url ? `Lokasi (Maps): ${item.maps_url}` : '',
        'Sumber: Kajian Islam Sangatta (https://kajianislamsangatta.com/jadwal-kajian)',
    ].filter(Boolean);

    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: item.title,
        dates: `${toGCalUtc(start)}/${toGCalUtc(end)}`,
        details: detailsParts.join('\n'),
        location: item.location ?? '',
        ctz: 'Asia/Makassar',
    });

    if (item.type === 'rutin') {
        const byDay = DAY_TO_RRULE[item.day_of_week ?? ''] ?? 'SU';
        params.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`);
    }

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const getIcsUrl = (item: PublicScheduleItem): string => `/jadwal-kajian/${item.id}/ics`;

export const formatScheduleDate = (item: PublicScheduleItem): string => {
    if (item.type === 'rutin') {
        return `Setiap ${item.day_of_week || '-'}`;
    }
    if (!item.schedule_date || !/^\d{4}-\d{2}-\d{2}$/.test(item.schedule_date)) {
        return item.schedule_date || '-';
    }
    const [y, m, d] = item.schedule_date.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};

export const getScheduleTypeLabel = (type: PublicScheduleItem['type']): string => {
    if (type === 'dauroh') return 'Dauroh';
    if (type === 'spesial') return 'Spesial';
    return 'Rutin';
};

export const getScheduleTypeBadgeClass = (type: PublicScheduleItem['type']): string => {
    if (type === 'dauroh') {
        return 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300';
    }
    if (type === 'spesial') {
        return 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300';
    }
    return 'border-primary/40 bg-primary/10 text-primary';
};

/**
 * Format a single schedule into a neat WhatsApp-ready announcement text.
 */
export const formatScheduleWaText = (item: PublicScheduleItem): string => {
    const typeTag =
        item.type === 'dauroh'
            ? 'DAUROH ILMIAH'
            : item.type === 'spesial'
              ? 'KAJIAN SPESIAL'
              : 'KAJIAN RUTIN';

    const lines = [
        `*${typeTag}*`,
        `*${item.title}*`,
        '',
        item.speaker ? `Pemateri: ${item.speaker}` : '',
        item.kitab ? `Kitab: ${item.kitab}` : '',
        `Hari/Tanggal: ${formatScheduleDate(item)}`,
        item.start_time || item.end_time
            ? `Waktu: ${item.start_time || '?'} – ${item.end_time || 'Selesai'} WITA`
            : '',
        item.location ? `Tempat: ${item.location}` : '',
        item.maps_url ? `Lokasi (Maps): ${item.maps_url}` : '',
        item.notes ? `\nCatatan: ${item.notes}` : '',
        '',
        'Info lengkap & pengingat kalender: https://kajianislamsangatta.com/jadwal-kajian',
        "Barakallahu fiikum — Kajian Islam Sangatta (Ma'had Ibnu Katsir)",
    ];

    return lines.filter((line, idx) => line !== '' || (idx > 0 && lines[idx - 1] !== '')).join('\n').trim();
};

/**
 * Build Schema.org Event ItemList JSON-LD for upcoming/active schedules.
 */
export const buildScheduleJsonLd = (schedules: PublicScheduleItem[], nowMs: number = Date.now()) => {
    const active = schedules
        .filter((s) => getScheduleHighlightState(s, nowMs) !== 'past')
        .slice(0, 15);

    const formatWitaIso = (d: Date) => {
        const wita = new Date(d.getTime() + 8 * 3600 * 1000);
        return `${wita.getUTCFullYear()}-${pad2(wita.getUTCMonth() + 1)}-${pad2(wita.getUTCDate())}T${pad2(wita.getUTCHours())}:${pad2(wita.getUTCMinutes())}:00+08:00`;
    };

    return {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Jadwal Kajian & Dauroh — Kajian Islam Sangatta',
        itemListElement: active.map((item, idx) => {
            const { start, end } = resolveStartEndUtc(item, nowMs);
            const img = getScheduleImageUrl(item);
            const absImg = img && /^https?:\/\//i.test(img)
                ? img
                : img
                  ? `https://kajianislamsangatta.com${img.startsWith('/') ? img : `/${img}`}`
                  : 'https://kajianislamsangatta.com/assets/logo-kis-share-new.png';

            return {
                '@type': 'ListItem',
                position: idx + 1,
                item: {
                    '@type': 'Event',
                    name: item.title,
                    startDate: formatWitaIso(start),
                    endDate: formatWitaIso(end),
                    eventStatus: 'https://schema.org/EventScheduled',
                    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
                    image: [absImg],
                    description: [
                        item.speaker ? `Pemateri: ${item.speaker}` : '',
                        item.kitab ? `Kitab: ${item.kitab}` : '',
                        item.notes ?? '',
                    ]
                        .filter(Boolean)
                        .join(' • ') || `Jadwal ${getScheduleTypeLabel(item.type)} di Sangatta.`,
                    location: {
                        '@type': 'Place',
                        name: item.location || "Ma'had Ibnu Katsir Sangatta",
                        address: {
                            '@type': 'PostalAddress',
                            streetAddress: item.location || 'Jl. Sawito Pinrang Kanal 3',
                            addressLocality: 'Sangatta Utara',
                            addressRegion: 'Kalimantan Timur',
                            addressCountry: 'ID',
                        },
                        ...(item.maps_url ? { hasMap: item.maps_url } : {}),
                    },
                    ...(item.speaker
                        ? { performer: { '@type': 'Person', name: item.speaker } }
                        : {}),
                    organizer: {
                        '@type': 'Organization',
                        name: 'Kajian Islam Sangatta',
                        url: 'https://kajianislamsangatta.com',
                    },
                },
            };
        }),
    };
};
