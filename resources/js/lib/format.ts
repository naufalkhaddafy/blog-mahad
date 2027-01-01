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
