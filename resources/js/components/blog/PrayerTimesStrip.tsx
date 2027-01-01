import { getHijriDate } from '@/lib/format';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Container } from '../Container';

export interface PrayerTimesData {
    lokasi: string;
    tanggal: string;
    date: string;
    imsak: string | null;
    subuh: string | null;
    terbit: string | null;
    dhuha: string | null;
    dzuhur: string | null;
    ashar: string | null;
    maghrib: string | null;
    isya: string | null;
}

const DISPLAY_SLOTS = [
    { key: 'subuh', label: 'Subuh', isFard: true },
    { key: 'dzuhur', label: 'Dzuhur', isFard: true },
    { key: 'ashar', label: 'Ashar', isFard: true },
    { key: 'maghrib', label: 'Maghrib', isFard: true },
    { key: 'isya', label: 'Isya', isFard: true },
] as const;

type PrayerKey = (typeof DISPLAY_SLOTS)[number]['key'];

function timeToSeconds(hhmm?: string | null): number | null {
    if (!hhmm) return null;
    const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return Number(m[1]) * 3600 + Number(m[2]) * 60;
}

function getNextPrayerInfo(data: PrayerTimesData, nowMs: number) {
    // Shift UTC clock by +8h for WITA (Asia/Makassar)
    const wita = new Date(nowMs + 8 * 60 * 60 * 1000);
    const nowSec = wita.getUTCHours() * 3600 + wita.getUTCMinutes() * 60 + wita.getUTCSeconds();

    const fardSlots: Array<{ key: PrayerKey; label: string; sec: number }> = [];
    for (const slot of DISPLAY_SLOTS) {
        if (!slot.isFard) continue;
        const sec = timeToSeconds(data[slot.key]);
        if (sec !== null) {
            fardSlots.push({ key: slot.key, label: slot.label, sec });
        }
    }

    if (fardSlots.length === 0) return null;

    for (const slot of fardSlots) {
        if (slot.sec > nowSec) {
            return {
                key: slot.key,
                label: slot.label,
                remainingSec: slot.sec - nowSec,
                tomorrow: false,
            };
        }
    }

    const first = fardSlots[0];
    return {
        key: first.key,
        label: first.label,
        remainingSec: 24 * 3600 - nowSec + first.sec,
        tomorrow: true,
    };
}

function formatCountdown(totalSec: number): string {
    const s = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

function getMasehiDateWita(date: Date): string {
    try {
        return new Intl.DateTimeFormat('id-ID', {
            timeZone: 'Asia/Makassar',
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(date);
    } catch {
        return '';
    }
}

export const PrayerTimesStrip = ({ prayerTimes }: { prayerTimes: PrayerTimesData | null }) => {
    const [nextInfo, setNextInfo] = useState<ReturnType<typeof getNextPrayerInfo>>(null);
    const [dateInfo, setDateInfo] = useState<{ masehi: string; hijri: string } | null>(null);

    useEffect(() => {
        if (!prayerTimes) return;
        const update = () => {
            const now = new Date();
            setNextInfo(getNextPrayerInfo(prayerTimes, now.getTime()));
            setDateInfo({
                masehi: getMasehiDateWita(now) || prayerTimes.tanggal,
                hijri: getHijriDate(now),
            });
        };
        update();
        const id = window.setInterval(update, 1000);
        return () => window.clearInterval(id);
    }, [prayerTimes]);

    if (!prayerTimes) return null;

    return (
        <section aria-label="Jadwal sholat Sangatta" className="py-5 lg:py-6">
            <Container className="max-w-7xl">
                <div className="border-border bg-card relative overflow-hidden rounded-2xl border p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        {/* Left info + live countdown */}
                        <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-center lg:gap-1.5">
                            <div>
                                <div className="text-gold-strong inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase">
                                    <span className="bg-gold inline-block h-1.5 w-1.5 rotate-45" />
                                    <span>Jadwal Sholat</span>
                                </div>
                                <p className="text-foreground mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                                    <MapPin className="text-primary size-3.5 shrink-0" />
                                    <span>{prayerTimes.lokasi}</span>
                                    <span className="text-muted-foreground text-xs font-medium">
                                        (WITA)
                                    </span>
                                </p>
                                <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                                    <CalendarDays className="size-3.5 shrink-0" />
                                    <span>{dateInfo ? dateInfo.masehi : prayerTimes.tanggal}</span>
                                    {dateInfo?.hijri && (
                                        <>
                                            <span aria-hidden="true">•</span>
                                            <span className="text-gold-strong font-semibold">
                                                {dateInfo.hijri}
                                            </span>
                                        </>
                                    )}
                                </p>
                            </div>

                            {nextInfo && (
                                <div className="border-gold/40 bg-gold/10 text-gold-strong inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold">
                                    <Clock className="size-3.5 shrink-0" />
                                    <span>
                                        Menuju {nextInfo.label}
                                        {nextInfo.tomorrow ? ' besok' : ''}
                                    </span>
                                    <span className="text-foreground font-mono font-bold tabular-nums">
                                        {formatCountdown(nextInfo.remainingSec)}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* 5-slot schedule grid */}
                        <div className="grid flex-1 grid-cols-3 gap-2 sm:grid-cols-5 lg:max-w-xl">
                            {DISPLAY_SLOTS.map((slot) => {
                                const time = prayerTimes[slot.key];
                                const isNext = nextInfo?.key === slot.key;

                                return (
                                    <div
                                        key={slot.key}
                                        className={`flex flex-col items-center justify-center rounded-xl border px-2.5 py-2.5 text-center transition-colors ${
                                            isNext
                                                ? 'border-gold bg-brand-deep text-brand-deep-foreground ring-gold/25 ring-1'
                                                : slot.isFard
                                                  ? 'border-border bg-secondary/50 text-foreground'
                                                  : 'border-border/60 bg-background text-muted-foreground'
                                        }`}
                                    >
                                        <span
                                            className={`text-[10px] font-semibold tracking-wider uppercase ${
                                                isNext ? 'text-gold' : 'text-muted-foreground'
                                            }`}
                                        >
                                            {slot.label}
                                        </span>
                                        <span className="mt-0.5 font-mono text-sm font-bold tabular-nums sm:text-base">
                                            {time || '--:--'}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </Container>
        </section>
    );
};
