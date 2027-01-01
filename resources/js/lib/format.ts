const INDO_MONTHS: Record<string, string> = {
    januari: 'JAN',
    jan: 'JAN',
    februari: 'FEB',
    feb: 'FEB',
    maret: 'MAR',
    mar: 'MAR',
    april: 'APR',
    apr: 'APR',
    mei: 'MEI',
    may: 'MEI',
    juni: 'JUN',
    jun: 'JUN',
    juli: 'JUL',
    jul: 'JUL',
    agustus: 'AGU',
    agu: 'AGU',
    ags: 'AGU',
    aug: 'AGU',
    september: 'SEP',
    sep: 'SEP',
    oktober: 'OKT',
    okt: 'OKT',
    oct: 'OKT',
    november: 'NOV',
    nov: 'NOV',
    desember: 'DES',
    des: 'DES',
    dec: 'DES',
};

export function parseIndoDate(value?: string | null) {
    if (!value) return { day: '—', month: '', year: '', full: '' };

    const iso = new Date(value);
    if (!Number.isNaN(iso.getTime())) {
        return {
            day: new Intl.DateTimeFormat('id-ID', { day: '2-digit' }).format(iso),
            month: new Intl.DateTimeFormat('id-ID', { month: 'short' })
                .format(iso)
                .toUpperCase()
                .replace('.', ''),
            year: String(iso.getFullYear()),
            full: new Intl.DateTimeFormat('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            }).format(iso),
        };
    }

    // Handle Indonesian formatted string such as "10 September 2026"
    const match = value.trim().match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?/);
    if (match) {
        const day = match[1].padStart(2, '0');
        const rawMonth = match[2].toLowerCase();
        const month = INDO_MONTHS[rawMonth] || match[2].slice(0, 3).toUpperCase();
        const year = match[3] || '';
        return { day, month, year, full: value };
    }

    return { day: '—', month: '', year: '', full: value };
}

export function extractSpeaker(rawTitle: string): string | null {
    if (!rawTitle) return null;

    const match = rawTitle.match(/(?:al[\s-]+)?ustadz\s+([^|\n]+)/i);
    if (!match) return null;

    let name = match[1]
        // Stop before honorifics, locations, or trailing descriptors
        .replace(
            /\b(?:hafidzhahullah|hafizhahullah|hafidzahullah|hafizahullah|hafizhohullah|hafidhohullah|rahimahullah|rahimahuallah|lc\.?|m\.a\.?|m\.?\s*pd\.?|masjid|mesjid|studio|ponpes|ma['’]?had|musholla|mushola|indahnya)\b.*$/i,
            '',
        )
        // Drop dangling dash suffixes like " - "
        .replace(/\s*[-–—]\s*$/, '')
        .replace(/^[\s.,:;–—-]+|[\s.,:;–—-]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    if (name.length < 3) return null;

    // Normalize to clean Title Case (keep lowercase after apostrophe e.g. Mu'ti, Khuza'ah)
    const titleCased = name
        .toLowerCase()
        .replace(/(^|[\s-])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);

    return `Ustadz ${titleCased}`;
}

export function parseRecordingTitle(rawTitle: string) {
    if (!rawTitle) {
        return { headline: 'Rekaman Kajian', speaker: null as string | null, meta: null as string | null };
    }

    const parts = rawTitle
        .split('||')
        .map((p) => p.trim())
        .filter(Boolean);

    if (parts.length <= 1) {
        return { headline: rawTitle, speaker: null, meta: null };
    }

    if (parts.length === 2) {
        return { headline: parts[0], speaker: parts[1], meta: null };
    }

    const headline = `${parts[0]} — ${parts[1]}`;
    const speaker = parts[2] || null;
    const meta = parts.slice(3).join(' · ') || null;

    return { headline, speaker, meta };
}

const HIJRI_MONTHS_ID = [
    '',
    'Muharram',
    'Shafar',
    "Rabi'ul Awal",
    "Rabi'ul Akhir",
    'Jumadil Awal',
    'Jumadil Akhir',
    'Rajab',
    "Sya'ban",
    'Ramadhan',
    'Syawwal',
    "Dzulqa'dah",
    'Dzulhijjah',
];

const GREGORIAN_MONTHS_REGEX =
    /\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|january|february|march|may|june|july|august|october|december)\b/i;

function toHijriFallback(date: Date): string {
    // Use WITA (Asia/Makassar, UTC+8) local date for Sangatta
    const wita = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    let y = wita.getUTCFullYear();
    let m = wita.getUTCMonth() + 1;
    const d = wita.getUTCDate();

    if (m < 3) {
        y -= 1;
        m += 12;
    }

    const a = Math.floor(y / 100);
    const b = 2 - a + Math.floor(a / 4);
    const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;

    let l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j =
        Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
        Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l =
        l -
        Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
        Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
        29;
    const month = Math.floor((24 * l) / 709);
    const day = l - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;

    return `${day} ${HIJRI_MONTHS_ID[month] || ''} ${year} H`.replace(/\s+/g, ' ').trim();
}

export function getHijriDate(date: Date = new Date()): string {
    const calendars = ['islamic-umalqura', 'islamic-civil', 'islamic'] as const;

    for (const cal of calendars) {
        try {
            const formatter = new Intl.DateTimeFormat('id-ID', {
                calendar: cal,
                timeZone: 'Asia/Makassar',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            } as Intl.DateTimeFormatOptions);

            const resolvedCal = formatter.resolvedOptions().calendar || '';
            if (!resolvedCal.toLowerCase().includes('islamic')) continue;

            const formatted = formatter.format(date);
            if (!formatted || GREGORIAN_MONTHS_REGEX.test(formatted)) continue;

            return formatted.replace(/\s*AH$/i, ' H').replace(/\s*H\s*H$/i, ' H');
        } catch {
            // Continue to next calendar / math fallback
        }
    }

    return toHijriFallback(date);
}

export function estimateReadingTime(html?: string | null): number {
    if (!html) return 1;
    const text = html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&[a-z#0-9]+;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!text) return 1;
    const words = text.split(' ').length;
    return Math.max(1, Math.round(words / 200));
}
