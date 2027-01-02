import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useRadioEcho } from '@/hooks/useRadioEcho';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    Airplay,
    ArrowRight,
    ArrowUpRight,
    AudioLines,
    BarChart3,
    DatabaseBackup,
    FolderTree,
    HardDrive,
    MessageCircleQuestion,
    Newspaper,
    Pencil,
    Plus,
    Radio,
    Settings,
    Trash2,
    TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

interface TopPage {
    url: string;
    path: string;
    total_views: number;
}

interface DailyVisit {
    visited_date: string;
    total_views: number;
}

interface ChannelStatusItem {
    id: number;
    name: string;
    status: string;
    listeners: number;
    songtitle: string | null;
}

interface ServerHealth {
    disk_free_bytes: number;
    disk_total_bytes: number;
    recordings_count: number;
    recordings_published: number;
    recordings_bytes: number;
    trashed_posts: number;
    latest_backup: string | null;
}

interface RecentPostItem {
    id: number;
    title: string;
    status: string;
    category: string;
    author: string;
    updated_at: string | null;
}

function formatBytes(bytes: number): string {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(i >= 3 ? 1 : 0)} ${units[i]}`;
}

function statusPillClass(status: string): string {
    switch (status) {
        case 'publish':
            return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
        case 'pending':
            return 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25';
        case 'draft':
            return 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';
        default:
            return 'bg-muted text-muted-foreground border-border';
    }
}

export default function Dashboard({
    posts,
    banner,
    channel,
    qna,
    visitsToday,
    visitsWeek,
    visitsTotal,
    topPages,
    dailyVisits,
    period = '7d',
    channelStatuses = [],
    serverHealth,
    recentPosts = [],
}: {
    posts: number;
    banner: number;
    channel: number;
    qna: number;
    visitsToday: number;
    visitsWeek: number;
    visitsTotal: number;
    topPages: TopPage[];
    dailyVisits: DailyVisit[];
    period?: string;
    channelStatuses?: ChannelStatusItem[];
    serverHealth?: ServerHealth;
    recentPosts?: RecentPostItem[];
}) {
    const { auth, app_version } = usePage<SharedData & { app_version?: string }>().props;
    const [loading, setLoading] = useState(false);
    const [liveChannels, setLiveChannels] = useState<ChannelStatusItem[]>(channelStatuses);

    useEffect(() => {
        setLiveChannels(channelStatuses);
    }, [channelStatuses]);

    useRadioEcho((payload) => {
        setLiveChannels((prev) =>
            prev.map((ch) =>
                ch.id === payload.id
                    ? {
                          ...ch,
                          status: payload.status,
                          listeners: payload.listeners,
                          songtitle: payload.songtitle ?? payload.servertitle ?? ch.songtitle,
                      }
                    : ch,
            ),
        );
    });

    const maxDailyViews = dailyVisits.length > 0 ? Math.max(...dailyVisits.map((d) => d.total_views)) : 1;

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    };

    const periodOptions = [
        { value: '1d', label: '1H' },
        { value: '7d', label: '7H' },
        { value: '30d', label: '30H' },
        { value: '365d', label: '1T' },
    ];

    const handlePeriodChange = (value: string) => {
        if (value === period) return;
        setLoading(true);
        router.get(
            '/dashboard',
            { period: value },
            {
                preserveScroll: true,
                only: ['topPages', 'dailyVisits', 'period'],
                onFinish: () => setLoading(false),
            },
        );
    };

    const totalDisk = serverHealth?.disk_total_bytes || 1;
    const usedDisk = serverHealth ? Math.max(0, totalDisk - serverHealth.disk_free_bytes) : 0;
    const usedPct = serverHealth ? Math.min(100, Math.round((usedDisk / totalDisk) * 100)) : 0;
    const totalListeners = liveChannels.reduce((sum, ch) => sum + (ch.listeners || 0), 0);

    const kpis = [
        {
            label: 'Total Postingan',
            value: posts,
            hint: `${banner} banner aktif`,
            icon: Newspaper,
            href: '/posts',
            highlight: false,
        },
        {
            label: 'Menunggu Review',
            value: qna,
            hint: qna > 0 ? 'Perlu segera dicek' : 'Semua sudah diproses',
            icon: MessageCircleQuestion,
            href: '/posts?status=pending',
            highlight: qna > 0,
        },
        {
            label: 'Kunjungan Hari Ini',
            value: visitsToday,
            hint: `${visitsWeek.toLocaleString('id-ID')} / 7 hari • ${visitsTotal.toLocaleString('id-ID')} total`,
            icon: Activity,
            href: '/visitors',
            highlight: false,
        },
        {
            label: 'Radio Aktif',
            value: channel,
            hint: `${totalListeners} pendengar saat ini`,
            icon: Radio,
            href: '/channels',
            highlight: false,
        },
    ];

    const shortcuts = [
        { label: 'Banner', desc: 'Kelola slider beranda', icon: Airplay, href: '/banner' },
        { label: 'Kategori', desc: 'Atur topik kajian', icon: FolderTree, href: '/category' },
        { label: 'Audio Rekaman', desc: 'Arsip & publikasi', icon: AudioLines, href: '/recordings' },
        { label: 'Pengaturan', desc: 'Profil & keamanan', icon: Settings, href: '/settings/profile' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard Admin" />

            <div className="flex w-full max-w-full min-w-0 flex-col gap-5 overflow-x-clip p-4 sm:p-6">
                {/* Compact Header */}
                <div className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                            Assalamu&apos;alaikum, {auth.user?.name || 'Admin'}
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Ringkasan konten, trafik kunjungan, dan status siaran Kajian Islam Sangatta.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <Button variant="outline" size="sm" asChild>
                            <a href="/" target="_blank" rel="noopener noreferrer">
                                Lihat Website <ArrowUpRight className="ml-1 size-3.5" />
                            </a>
                        </Button>
                        <Button size="sm" asChild>
                            <Link href={route('posts.create')}>
                                <Plus className="mr-1 size-4" /> Tulis Artikel
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 4 Clean KPI Cards */}
                <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {kpis.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link key={item.label} href={item.href} className="group block min-w-0">
                                <Card
                                    className={`h-full min-w-0 gap-2 overflow-hidden py-4 transition-colors ${
                                        item.highlight
                                            ? 'border-amber-500/50 bg-amber-500/5 hover:border-amber-500'
                                            : 'hover:border-primary/45'
                                    }`}
                                >
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-0">
                                        <CardTitle className="text-muted-foreground text-xs font-medium">
                                            {item.label}
                                        </CardTitle>
                                        <span
                                            className={`inline-flex size-8 items-center justify-center rounded-lg border ${
                                                item.highlight
                                                    ? 'border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                                    : 'border-border bg-secondary text-primary'
                                            }`}
                                        >
                                            <Icon className="size-4" />
                                        </span>
                                    </CardHeader>
                                    <CardContent className="px-4 pt-1">
                                        <div className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                                            {Number(item.value).toLocaleString('id-ID')}
                                        </div>
                                        <p className="text-muted-foreground mt-1 truncate text-xs">
                                            {item.hint}
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}
                </div>

                {/* Main Row: Chart (8) + Radio & Server Health (4) */}
                <div className="grid min-w-0 gap-5 lg:grid-cols-12">
                    <Card className="relative flex min-w-0 flex-col overflow-hidden lg:col-span-8">
                        {loading && (
                            <div className="bg-background/70 absolute inset-0 z-10 flex items-center justify-center rounded-xl backdrop-blur-[2px]">
                                <div className="border-border border-t-primary size-7 animate-spin rounded-full border-2" />
                            </div>
                        )}
                        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <BarChart3 className="text-primary size-4" />
                                    Kunjungan Harian
                                </CardTitle>
                                <CardDescription>Unique pageviews halaman publik</CardDescription>
                            </div>
                            <div className="bg-muted inline-flex w-fit items-center gap-0.5 rounded-lg p-1">
                                {periodOptions.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => handlePeriodChange(opt.value)}
                                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                            period === opt.value
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </CardHeader>
                        <CardContent className="min-w-0 flex-1 pt-2">
                            {dailyVisits.length > 0 ? (() => {
                                const count = dailyVisits.length;
                                const isDense = count > 14;
                                const labelStep = count <= 10 ? 1 : Math.ceil(count / 6);
                                return (
                                    <div className="w-full min-w-0 space-y-2">
                                        <div
                                            className={`flex w-full items-end ${
                                                count > 40 ? 'gap-px' : count > 14 ? 'gap-0.5' : 'gap-1'
                                            }`}
                                            style={{ height: 196 }}
                                        >
                                            {dailyVisits.map((day, i) => {
                                                const barPct =
                                                    maxDailyViews > 0
                                                        ? Math.max((day.total_views / maxDailyViews) * 100, 4)
                                                        : 4;
                                                return (
                                                    <div
                                                        key={day.visited_date || i}
                                                        title={`${formatDate(day.visited_date)}: ${day.total_views} views`}
                                                        className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                                                    >
                                                        {!isDense && (
                                                            <span className="text-muted-foreground group-hover:text-foreground mb-1 text-[10px] font-medium tabular-nums transition-colors sm:text-[11px]">
                                                                {day.total_views}
                                                            </span>
                                                        )}
                                                        <div
                                                            className="bg-primary/80 group-hover:bg-primary w-full rounded-t-sm transition-colors"
                                                            style={{ height: `${Math.min(isDense ? 100 : 86, (barPct / 100) * (isDense ? 100 : 86))}%` }}
                                                        />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <div className="text-muted-foreground flex w-full items-center justify-between border-t pt-1.5 text-[10px] tabular-nums">
                                            {dailyVisits.map((day, i) => {
                                                const showLabel =
                                                    i === 0 || i === count - 1 || i % labelStep === 0;
                                                if (isDense && !showLabel) return null;
                                                return (
                                                    <span
                                                        key={`lbl-${day.visited_date || i}`}
                                                        className={isDense ? 'whitespace-nowrap' : 'min-w-0 flex-1 truncate text-center'}
                                                    >
                                                        {formatDate(day.visited_date)}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })() : (
                                <div className="text-muted-foreground flex h-[220px] flex-col items-center justify-center text-center">
                                    <BarChart3 className="mb-2 size-8 opacity-25" />
                                    <p className="text-sm font-medium">Belum ada data kunjungan</p>
                                    <p className="text-xs">Grafik akan terisi otomatis saat website dikunjungi.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="flex min-w-0 flex-col overflow-hidden lg:col-span-4">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Radio className="text-primary size-4" />
                                Siaran &amp; Sistem
                            </CardTitle>
                            <CardDescription>Status channel radio dan penyimpanan</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
                            <div className="space-y-2">
                                {liveChannels.length > 0 ? (
                                    liveChannels.map((ch) => {
                                        const isLive = ch.status === 'live';
                                        return (
                                            <div
                                                key={ch.id}
                                                className="bg-secondary/50 border-border flex items-start justify-between gap-2 rounded-lg border px-3 py-2"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span
                                                            className={`size-2 shrink-0 rounded-full ${
                                                                isLive
                                                                    ? 'animate-pulse bg-emerald-500'
                                                                    : 'bg-amber-500'
                                                            }`}
                                                        />
                                                        <span className="truncate text-xs font-semibold">
                                                            {ch.name}
                                                        </span>
                                                    </div>
                                                    {ch.songtitle && (
                                                        <p className="text-muted-foreground mt-0.5 truncate text-[11px]">
                                                            {ch.songtitle}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="bg-card border-border text-foreground shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                                                    {ch.listeners}
                                                </span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <p className="text-muted-foreground text-xs">Tidak ada channel aktif.</p>
                                )}
                            </div>

                            {serverHealth && (
                                <div className="space-y-2.5 border-t pt-3 text-xs">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                                <HardDrive className="size-3.5" /> Disk Server
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {formatBytes(serverHealth.disk_free_bytes)} bebas
                                            </span>
                                        </div>
                                        <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                            <div
                                                className={`h-full rounded-full transition-all ${
                                                    usedPct >= 85
                                                        ? 'bg-red-500'
                                                        : usedPct >= 70
                                                          ? 'bg-amber-500'
                                                          : 'bg-primary'
                                                }`}
                                                style={{ width: `${usedPct}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                            <AudioLines className="size-3.5" /> Rekaman
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                            {serverHealth.recordings_published}/{serverHealth.recordings_count} •{' '}
                                            {formatBytes(serverHealth.recordings_bytes)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                            <Trash2 className="size-3.5" /> Sampah Post
                                        </span>
                                        <Link
                                            href="/posts?trashed=1"
                                            className="text-primary font-semibold hover:underline"
                                        >
                                            {serverHealth.trashed_posts} item
                                        </Link>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                            <DatabaseBackup className="size-3.5" /> Backup
                                        </span>
                                        <span className="font-semibold">
                                            {serverHealth.latest_backup || 'Belum ada'}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px]">
                                <span>
                                    Versi{' '}
                                    <span className="bg-muted text-foreground rounded px-1.5 py-0.5 font-mono font-semibold">
                                        {app_version || 'dev'}
                                    </span>
                                </span>
                                {Boolean(auth.user?.last_login_at) && (
                                    <span>
                                        Login{' '}
                                        {new Date(String(auth.user.last_login_at)).toLocaleString('id-ID', {
                                            dateStyle: 'short',
                                            timeStyle: 'short',
                                        })}
                                    </span>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Bottom Row: Recent Activity (7) + Top Pages & Quick Links (5) */}
                <div className="grid min-w-0 gap-5 lg:grid-cols-12">
                    <Card className="min-w-0 overflow-hidden lg:col-span-7">
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="text-base">Aktivitas Konten Terbaru</CardTitle>
                                <CardDescription>5 postingan terakhir dibuat atau diubah</CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href="/posts">
                                    Semua <ArrowRight className="ml-1 size-3.5" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="pt-0">
                            {recentPosts.length > 0 ? (
                                <div className="divide-y">
                                    {recentPosts.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <Link
                                                    href={`/posts/${item.id}/edit`}
                                                    className="hover:text-primary block truncate text-sm font-semibold transition-colors"
                                                >
                                                    {item.title}
                                                </Link>
                                                <p className="text-muted-foreground mt-0.5 text-xs">
                                                    {item.category} • {item.author} • {item.updated_at}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-2">
                                                <span
                                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusPillClass(item.status)}`}
                                                >
                                                    {item.status}
                                                </span>
                                                <Button variant="outline" size="icon" className="size-8" asChild>
                                                    <Link
                                                        href={`/posts/${item.id}/edit`}
                                                        aria-label={`Edit ${item.title}`}
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-muted-foreground py-8 text-center text-sm">
                                    Belum ada aktivitas postingan.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
                        <Card className="min-w-0 overflow-hidden">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <TrendingUp className="text-primary size-4" />
                                    Halaman Populer
                                </CardTitle>
                                <CardDescription>Top 5 berdasarkan periode grafik</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-0">
                                {topPages.length > 0 ? (
                                    <div className="space-y-3">
                                        {topPages.map((page, index) => {
                                            const widthPercent = topPages[0]?.total_views
                                                ? (page.total_views / topPages[0].total_views) * 100
                                                : 0;
                                            return (
                                                <div key={index} className="space-y-1">
                                                    <div className="flex items-center justify-between gap-2 text-xs">
                                                        <span
                                                            className="max-w-[75%] truncate font-medium"
                                                            title={page.path}
                                                        >
                                                            {page.path === '/' ? 'Beranda' : page.path}
                                                        </span>
                                                        <span className="text-muted-foreground shrink-0 font-semibold tabular-nums">
                                                            {page.total_views} views
                                                        </span>
                                                    </div>
                                                    <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                                        <div
                                                            className="bg-primary/75 h-full rounded-full transition-all duration-300"
                                                            style={{ width: `${widthPercent}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground py-6 text-center text-sm">
                                        Belum ada data halaman populer.
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        <div className="grid grid-cols-2 gap-2.5">
                            {shortcuts.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className="group border-border bg-card hover:border-primary/45 flex items-center gap-2.5 rounded-xl border p-3 transition-colors"
                                    >
                                        <span className="bg-secondary text-primary inline-flex size-8 shrink-0 items-center justify-center rounded-lg">
                                            <Icon className="size-4" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-semibold">{item.label}</p>
                                            <p className="text-muted-foreground truncate text-[11px]">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
