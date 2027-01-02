import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useRadioEcho } from '@/hooks/useRadioEcho';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { AudioLines, BookOpen, Check, ChevronDown, Copy, ExternalLink, Radio, RefreshCw, Users, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
    {
        title: 'Monitoring',
        href: '#',
    },
    {
        title: 'Live Stream',
        href: '/radio/live-stream',
    },
];

interface ChannelStats {
    id: number;
    channel_name: string;
    channel_url: string;
    channel_image: string | null;
    channel_status: string;
    auto_record?: boolean;
    streamstatus?: number | null;
    currentlisteners?: number;
    peaklisteners?: number | null;
    servertitle?: string | null;
    songtitle?: string | null;
    is_offline?: boolean;
    updated_at?: string | null;
}

const resolveImageUrl = (image: string | null) => {
    if (!image) return null;
    return /^https?:\/\//i.test(image) ? image : `/storage/${image}`;
};

const getHostLabel = (url: string) => {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
};

function ChannelLogo({
    src,
    name,
    isLive,
    isOffline,
}: {
    src: string | null;
    name: string;
    isLive: boolean;
    isOffline: boolean;
}) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div
                className={cn(
                    'flex size-14 shrink-0 items-center justify-center rounded-xl border sm:size-16',
                    isLive
                        ? 'border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400'
                        : 'border-border bg-muted text-muted-foreground',
                )}
            >
                <Radio className="size-6 sm:size-7" />
            </div>
        );
    }

    return (
        <div
            className={cn(
                'relative size-14 shrink-0 overflow-hidden rounded-xl border bg-background shadow-sm sm:size-16',
                isLive ? 'border-red-500/60 ring-2 ring-red-500/20' : 'border-border',
            )}
        >
            <img
                src={src}
                alt={name}
                loading="lazy"
                onError={() => setFailed(true)}
                className={cn('h-full w-full object-contain', isOffline && 'opacity-60 grayscale')}
            />
        </div>
    );
}

const TITLE_TEMPLATES = [
    {
        label: 'Kajian Rutin (Kitab)',
        template: 'Kajian Rutin Senin || Kitab Ushul Tsalatsah - Judul Bab || Ustadz Abu Muhammad Ashadi || Masjid Al-Abror - Ponpes Ibnu Katsir',
    },
    {
        label: 'Dauroh',
        template: 'Dauroh Sesi 1 || Tema Kajian || Ustadz Qomar Zainuddin Abdullah || Masjid Agung Cimahi',
    },
    {
        label: "Khutbah Jum'at",
        template: 'Khutbah Jumat || Tema Khutbah || Ustadz Abu Faiz || Masjid Abu Bakar Ash-Shiddiq',
    },
    {
        label: 'Tahsin / Bahasa Arab',
        template: "Indahnya Tahsin Al-Qur'an || Latihan Surat Al-Muthaffifin || Ustadz Ikhwan || Studio Indah Siar 91.8 FM",
    },
];

function MetadataFormatGuide() {
    const [open, setOpen] = useState(false);
    const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

    const copyTemplate = async (text: string, idx: number) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 1800);
        } catch {
            // Clipboard API blocked
        }
    };

    return (
        <Card className="overflow-hidden py-0">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 sm:px-5"
            >
                <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <BookOpen className="size-4" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold">Panduan Format Judul Siaran</p>
                        <p className="truncate text-xs text-muted-foreground">
                            Standar penulisan songtitle agar pemateri, kitab, lokasi &amp; tipe terekstrak otomatis.
                        </p>
                    </div>
                </div>
                <ChevronDown
                    className={cn(
                        'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
                        open && 'rotate-180',
                    )}
                />
            </button>

            {open && (
                <CardContent className="space-y-4 border-t border-border/70 px-4 py-4 text-xs sm:px-5">
                    <div className="rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5">
                        <p className="mb-1 text-[10px] font-semibold tracking-wider text-primary uppercase">
                            Format Baku (Pisahkan dengan ||)
                        </p>
                        <code className="block break-words font-mono text-xs font-medium text-foreground">
                            [Label Acara] || [Kitab / Tema] || Ustadz [Nama Lengkap] || [Lokasi]
                        </code>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="space-y-2">
                            <p className="font-semibold text-foreground">Aturan Penting</p>
                            <ul className="space-y-1.5 text-muted-foreground">
                                <li>• Awali pemateri dengan <strong className="text-foreground">Ustadz</strong> di segmen terpisah (tanpa lokasi/gelar/doa).</li>
                                <li>• Awali nama kitab dengan <strong className="text-foreground">Kitab</strong> agar otomatis masuk filter Kitab.</li>
                                <li>• Awali lokasi dengan <strong className="text-foreground">Masjid</strong>, <strong className="text-foreground">Studio</strong>, <strong className="text-foreground">Ma&apos;had</strong>, atau <strong className="text-foreground">Ponpes</strong>.</li>
                                <li>• Hindari underscore (<code>_</code>), tag <code>(KlikHost 1)</code>, dan awalan <code>LIVE/ONAIR</code> ganda.</li>
                            </ul>
                        </div>

                        <div className="space-y-2">
                            <p className="font-semibold text-foreground">Kata Kunci Deteksi Tipe</p>
                            <div className="flex flex-wrap gap-1.5">
                                <Badge variant="outline" className="font-normal"><strong>dauroh</strong> / daurah / tabligh akbar</Badge>
                                <Badge variant="outline" className="font-normal"><strong>khutbah</strong> / jum&apos;at</Badge>
                                <Badge variant="outline" className="font-normal"><strong>tahsin</strong> / tajwid / nahwu / shorof / bahasa arab</Badge>
                                <Badge variant="outline" className="font-normal">lainnya → <strong>rutin</strong></Badge>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="font-semibold text-foreground">Contoh Siap Salin</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {TITLE_TEMPLATES.map((item, idx) => (
                                <div
                                    key={item.label}
                                    className="flex flex-col justify-between gap-2 rounded-xl border bg-muted/25 p-3"
                                >
                                    <div>
                                        <p className="mb-1 text-[11px] font-semibold text-foreground">
                                            {item.label}
                                        </p>
                                        <p className="break-words font-mono text-[11px] leading-relaxed text-muted-foreground">
                                            {item.template}
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-7 w-fit gap-1.5 text-[11px]"
                                        onClick={() => copyTemplate(item.template, idx)}
                                    >
                                        {copiedIdx === idx ? (
                                            <>
                                                <Check className="size-3 text-emerald-600" />
                                                Disalin
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="size-3" />
                                                Salin Template
                                            </>
                                        )}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                        Dokumentasi lengkap: <code className="rounded bg-muted px-1.5 py-0.5 font-mono">docs/stream-metadata-guide.md</code> · Backfill manual: <code className="rounded bg-muted px-1.5 py-0.5 font-mono">php artisan recordings:backfill-metadata --force --normalize</code>
                    </p>
                </CardContent>
            )}
        </Card>
    );
}

export default function LiveStream({ channels }: { channels: ChannelStats[] }) {
    const [refreshing, setRefreshing] = useState(false);
    const [liveChannels, setLiveChannels] = useState<ChannelStats[]>(channels);

    useEffect(() => {
        setLiveChannels(channels);
    }, [channels]);

    const isChannelLive = (channel: ChannelStats) => channel.channel_status === 'live' || channel.streamstatus === 1;
    const isChannelOffline = (channel: ChannelStats) =>
        !isChannelLive(channel) && Boolean(channel.is_offline || /offline/i.test(channel.songtitle ?? ''));

    const sortChannels = useCallback((list: ChannelStats[]) => {
        const rank = (ch: ChannelStats) =>
            ch.channel_status === 'live' || ch.streamstatus === 1
                ? 0
                : ch.is_offline || /offline/i.test(ch.songtitle ?? '')
                  ? 2
                  : 1;
        return [...list].sort((a, b) => {
            const r = rank(a) - rank(b);
            if (r !== 0) return r;
            const l = (b.currentlisteners ?? 0) - (a.currentlisteners ?? 0);
            if (l !== 0) return l;
            return a.channel_name.localeCompare(b.channel_name);
        });
    }, []);

    const wsState = useRadioEcho((payload) => {
        setLiveChannels((prev) =>
            sortChannels(
                prev.map((ch) =>
                    ch.id === payload.id
                        ? {
                              ...ch,
                              channel_status: payload.status,
                              currentlisteners: payload.listeners,
                              servertitle: payload.servertitle ?? ch.servertitle,
                              songtitle: payload.songtitle ?? ch.songtitle,
                              is_offline: payload.isOffline,
                          }
                        : ch,
                ),
            ),
        );
    });

    const liveCount = liveChannels.filter(isChannelLive).length;
    const totalListeners = liveChannels.reduce((sum, ch) => sum + (isChannelOffline(ch) ? 0 : ch.currentlisteners ?? 0), 0);

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            only: ['channels'],
            onFinish: () => setRefreshing(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Live Stream Monitoring" />

            <div className="flex h-full min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Live Stream Radio</h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau seluruh channel radio yang aktif, status siaran langsung, dan jumlah pendengar.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Badge
                            variant="outline"
                            className={cn(
                                'gap-1.5 px-2.5 py-1 text-xs font-medium',
                                wsState === 'connected' && 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                            )}
                            title={`Status WebSocket: ${wsState}`}
                        >
                            {wsState === 'connected' ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5 opacity-60" />}
                            {wsState === 'connected' ? 'Realtime' : wsState === 'connecting' ? 'Connecting...' : 'Offline WS'}
                        </Badge>
                        <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs font-medium">
                            <Radio className="size-3.5 text-primary" />
                            {liveChannels.length} Aktif
                        </Badge>
                        <Badge
                            variant="outline"
                            className={cn(
                                'gap-1.5 px-2.5 py-1 text-xs font-medium',
                                liveCount > 0 && 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400',
                            )}
                        >
                            <span className="relative flex size-2">
                                {liveCount > 0 && (
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                                )}
                                <span
                                    className={cn('relative inline-flex size-2 rounded-full', liveCount > 0 ? 'bg-red-500' : 'bg-muted-foreground/50')}
                                />
                            </span>
                            {liveCount} Live
                        </Badge>
                        <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs font-medium">
                            <Users className="size-3.5 text-muted-foreground" />
                            {totalListeners.toLocaleString('id-ID')} Pendengar
                        </Badge>
                        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing} className="gap-1.5">
                            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
                            Refresh
                        </Button>
                    </div>
                </div>

                {liveChannels.length === 0 ? (
                    <Card className="border-dashed">
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                <Radio className="size-6" />
                            </div>
                            <div className="space-y-1">
                                <p className="font-medium">Belum ada channel radio yang aktif</p>
                                <p className="text-sm text-muted-foreground">Aktifkan channel di menu Channels untuk mulai memantau status siaran.</p>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {liveChannels.map((channel) => {
                            const isLive = isChannelLive(channel);
                            const isOffline = isChannelOffline(channel);
                            const imageUrl = resolveImageUrl(channel.channel_image);
                            const displayTitle = channel.songtitle || channel.servertitle || (isOffline ? 'Radio sedang offline' : 'Tidak ada judul siaran');
                            const hasPeak = channel.peaklisteners !== null && channel.peaklisteners !== undefined;

                            return (
                                <Card
                                    key={channel.id}
                                    className={cn(
                                        'min-w-0 overflow-hidden transition-all',
                                        isLive
                                            ? 'border-red-500/70 shadow-md shadow-red-500/10 ring-2 ring-red-500/20 hover:shadow-lg hover:shadow-red-500/15'
                                            : isOffline
                                              ? 'border-border/80 opacity-85 shadow-sm'
                                              : 'border-border bg-card shadow-sm hover:shadow-md',
                                    )}
                                >
                                    {isLive && (
                                        <div className="h-1 w-full bg-linear-to-r from-red-500 via-rose-500 to-orange-500" aria-hidden="true" />
                                    )}

                                    <CardContent className="flex h-full min-w-0 flex-col p-0">
                                        <div
                                            className={cn(
                                                'relative flex min-w-0 items-start gap-3.5 border-b p-4 sm:p-5',
                                                isLive
                                                    ? 'border-red-500/25 bg-linear-to-br from-red-500/12 via-rose-500/5 to-transparent'
                                                    : isOffline
                                                      ? 'border-border/60 bg-muted/40'
                                                      : 'border-border/60 bg-linear-to-br from-primary/8 via-transparent to-transparent',
                                            )}
                                        >
                                            <ChannelLogo
                                                src={imageUrl}
                                                name={channel.channel_name}
                                                isLive={isLive}
                                                isOffline={isOffline}
                                            />

                                            <div className="min-w-0 flex-1 space-y-2">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    {isLive ? (
                                                        <div className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm">
                                                            <span className="relative flex size-2">
                                                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
                                                                <span className="relative inline-flex size-2 rounded-full bg-white" />
                                                            </span>
                                                            LIVE ON AIR
                                                        </div>
                                                    ) : isOffline ? (
                                                        <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-600 px-2.5 py-0.5 text-[11px] font-medium text-white dark:bg-slate-700">
                                                            <WifiOff className="size-3" />
                                                            OFFLINE
                                                        </div>
                                                    ) : (
                                                        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-700 ring-1 ring-inset ring-amber-500/35 dark:text-amber-400">
                                                            <span className="size-1.5 rounded-full bg-amber-500" />
                                                            {channel.channel_status === 'record' ? 'REKAMAN' : 'AKTIF'}
                                                        </div>
                                                    )}
                                                    {channel.auto_record === false && (
                                                        <div className="bg-muted text-muted-foreground inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
                                                            Auto Rec OFF
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="truncate text-base font-bold leading-tight sm:text-lg" title={channel.channel_name}>
                                                        {channel.channel_name}
                                                    </h3>
                                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{getHostLabel(channel.channel_url)}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-1 min-w-0 flex-col gap-4 p-4 sm:p-5">
                                            <div className="flex min-w-0 items-start gap-3">
                                                <div
                                                    className={cn(
                                                        'shrink-0 rounded-lg p-2',
                                                        isLive
                                                            ? 'bg-red-500/15 text-red-600 dark:bg-red-500/20 dark:text-red-400'
                                                            : isOffline
                                                              ? 'bg-muted text-muted-foreground'
                                                              : 'bg-primary/10 text-primary',
                                                    )}
                                                >
                                                    {isOffline ? <WifiOff className="size-4" /> : <AudioLines className="size-4" />}
                                                </div>
                                                <div className="min-w-0 space-y-1">
                                                    <p
                                                        className={cn(
                                                            'text-[11px] font-semibold uppercase tracking-wider',
                                                            isLive ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground',
                                                        )}
                                                    >
                                                        {isLive ? 'Siaran Langsung' : isOffline ? 'Status Stream' : 'Sedang Diputar'}
                                                    </p>
                                                    <p className="line-clamp-2 break-words text-sm font-medium leading-snug" title={displayTitle}>
                                                        {displayTitle}
                                                    </p>
                                                </div>
                                            </div>

                                            <div
                                                className={cn(
                                                    'mt-auto rounded-xl border p-3.5',
                                                    isLive ? 'border-red-500/25 bg-red-500/5' : 'border-border/60 bg-muted/50',
                                                )}
                                            >
                                                <div className={cn('grid gap-3', hasPeak ? 'grid-cols-2' : 'grid-cols-1')}>
                                                    <div>
                                                        <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                                            <Users className="size-3.5" /> Pendengar
                                                        </p>
                                                        <p
                                                            className={cn(
                                                                'text-2xl font-bold tabular-nums',
                                                                isLive ? 'text-red-600 dark:text-red-400' : 'text-foreground',
                                                            )}
                                                        >
                                                            {(isOffline ? 0 : channel.currentlisteners ?? 0).toLocaleString('id-ID')}
                                                        </p>
                                                    </div>
                                                    {hasPeak && (
                                                        <div className="border-l border-border pl-3">
                                                            <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                                                <Users className="size-3.5 opacity-60" /> Peak
                                                            </p>
                                                            <p className="text-lg font-semibold tabular-nums text-foreground/85">
                                                                {(isOffline ? 0 : channel.peaklisteners ?? 0).toLocaleString('id-ID')}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex min-w-0 items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                                                <span className="truncate">
                                                    {isLive ? 'Siaran langsung aktif' : isOffline ? 'Stream tidak terjangkau' : 'Mode rekaman / otomatis'}
                                                </span>
                                                <a
                                                    href={channel.channel_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground/80 transition-colors hover:text-primary"
                                                >
                                                    Buka Stream
                                                    <ExternalLink className="size-3" />
                                                </a>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}

                <MetadataFormatGuide />
            </div>
        </AppLayout>
    );
}
