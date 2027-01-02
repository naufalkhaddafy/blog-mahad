import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { format, formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import { Activity, BarChart, Download, FolderTree, Globe, Headphones, MonitorPlay, Users } from 'lucide-react';
import { useState } from 'react';
import { DateRange } from 'react-day-picker';
import { BrowserChart, BrowserStat, DailyVisit, DeviceChart, parseLocalDate, TrafficChart } from './Partials/VisitorCharts';

interface Stat {
    totalPageVisits: number;
    todayPageVisits: number;
    totalUniqueVisitors: number;
    todayUniqueVisitors: number;
    totalAudioPlays?: number;
}

interface TopRecording {
    id: number;
    title: string;
    channel_name: string | null;
    play_count: number;
    created_at: string | null;
}

interface CategoryStat {
    id: number;
    name: string;
    posts_count: number;
}

interface TopPage {
    url: string;
    path: string;
    total_views: number;
}

interface Visit {
    id: number;
    url: string;
    ip_address: string;
    user_agent: string;
    referer: string;
    created_at: string;
    user?: {
        name: string;
    };
}

interface PaginationLinkType {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginatedVisits {
    data: Visit[];
    links: PaginationLinkType[];
    current_page: number;
    last_page: number;
    total: number;
    from: number;
    to: number;
}

interface VisitorsProps {
    stats: Stat;
    dailyVisits: DailyVisit[];
    topPages: TopPage[];
    browserStats: BrowserStat[];
    topRecordings?: TopRecording[];
    categoryStats?: CategoryStat[];
    recentVisits: PaginatedVisits;
    filters: {
        start_date: string;
        end_date: string;
    };
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
    {
        title: 'Visitor Stats',
        href: '/visitors',
    },
];

export default function Visitors({
    stats,
    dailyVisits,
    topPages,
    browserStats,
    topRecordings = [],
    categoryStats = [],
    recentVisits,
    filters,
}: VisitorsProps) {
    const statCards = [
        {
            title: 'Total View',
            value: stats.totalPageVisits,
            icon: BarChart,
            gradient: 'bg-gradient-to-br from-indigo-500 to-purple-600',
            description: 'Statistik Keseluruhan',
        },
        {
            title: 'View Hari Ini',
            value: stats.todayPageVisits,
            icon: Activity,
            gradient: 'bg-gradient-to-br from-blue-500 to-cyan-600',
            description: 'Hari ini',
        },
        {
            title: 'Total Visitor Unik',
            value: stats.totalUniqueVisitors,
            icon: Users,
            gradient: 'bg-gradient-to-br from-emerald-500 to-teal-600',
            description: 'Pengunjung unik (sesi)',
        },
        {
            title: 'Visitor Hari ini',
            value: stats.todayUniqueVisitors,
            icon: MonitorPlay,
            gradient: 'bg-gradient-to-br from-orange-500 to-red-600',
            description: 'Hari ini',
        },
    ];

    const initialDateRange: DateRange | undefined = filters.start_date
        ? {
              from: parseLocalDate(filters.start_date),
              to: parseLocalDate(filters.end_date),
          }
        : undefined;

    const [date, setDate] = useState<DateRange | undefined>(initialDateRange);
    const [activeTab, setActiveTab] = useState<'device' | 'browser'>('device');

    const handleFilter = (range: DateRange | undefined) => {
        setDate(range);
        if (range?.from && range?.to) {
            router.get(
                '/visitors',
                {
                    start_date: format(range.from, 'yyyy-MM-dd'),
                    end_date: format(range.to, 'yyyy-MM-dd'),
                },
                { preserveState: true, preserveScroll: true, replace: true }
            );
        } else if (!range) {
            router.get('/visitors', {}, { preserveState: true, preserveScroll: true, replace: true });
        }
    };

    const totalTopViews = topPages.reduce((sum, p) => sum + (Number(p.total_views) || 0), 0);

    const exportUrl = (() => {
        const params = new URLSearchParams();
        if (filters.start_date) params.set('start_date', filters.start_date);
        if (filters.end_date) params.set('end_date', filters.end_date);
        const qs = params.toString();
        return `/visitors/export${qs ? `?${qs}` : ''}`;
    })();

    const filterLabel =
        filters.start_date && filters.end_date
            ? `${format(parseLocalDate(filters.start_date) ?? new Date(), 'dd MMM yyyy', { locale: id })} – ${format(parseLocalDate(filters.end_date) ?? new Date(), 'dd MMM yyyy', { locale: id })}`
            : 'Semua Data';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Visitor Stats" />

            <div className="flex min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                {/* Header components */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Visitor Stats</h1>
                        <p className="text-sm text-muted-foreground">Pantau detail trafik kunjungan website Anda.</p>
                    </div>

                    {/* Date Filter + Export CSV */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <DateRangePicker
                            value={date}
                            onChange={handleFilter}
                            className="bg-background w-full sm:w-[260px]"
                        />
                        <Button variant="outline" size="sm" className="h-9 shrink-0" asChild>
                            <a href={exportUrl}>
                                <Download className="mr-1.5 size-4" /> Export CSV
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
                    {statCards.map((stat, i) => (
                        <Card key={i} className="group relative min-w-0 overflow-hidden transition-colors hover:border-primary/40">
                            <div className={`absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1] ${stat.gradient}`} />
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-xs font-medium text-muted-foreground sm:text-sm">{stat.title}</CardTitle>
                                <div className={`rounded-lg p-2 text-white shadow-sm ${stat.gradient}`}>
                                    <stat.icon className="size-4" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                                    {Number(stat.value).toLocaleString('id-ID')}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">{stat.description}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="relative grid min-w-0 gap-5 lg:grid-cols-3 sm:gap-6">
                    {/* Kolom Kanan: Halaman Populer */}
                    <div className="order-2 min-w-0 lg:col-span-1">
                        <Card className="flex h-full min-w-0 flex-col overflow-hidden">
                            <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 pb-4">
                                <div className="rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 p-2 text-white shadow-sm">
                                    <Globe className="size-4" />
                                </div>
                                <div className="min-w-0">
                                    <CardTitle className="text-base font-semibold">Halaman Populer</CardTitle>
                                    <p className="truncate text-xs text-muted-foreground">Top {topPages.length} berdasarkan rentang tanggal</p>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 pt-4">
                                {topPages.length > 0 ? (
                                    <div className="space-y-3.5">
                                        {topPages.map((page, index) => {
                                            const views = Number(page.total_views) || 0;
                                            const topViews = Number(topPages[0]?.total_views) || 1;
                                            const widthPercent = (views / topViews) * 100;
                                            const sharePct = totalTopViews > 0 ? Math.round((views / totalTopViews) * 100) : 0;
                                            return (
                                                <div key={`${page.path}-${index}`} className="group space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2 text-sm">
                                                        <span className="flex min-w-0 items-center gap-2">
                                                            <span
                                                                className={cn(
                                                                    'inline-flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold tabular-nums',
                                                                    index < 3
                                                                        ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                                                                        : 'bg-muted text-muted-foreground',
                                                                )}
                                                            >
                                                                {index + 1}
                                                            </span>
                                                            <span className="truncate font-medium" title={page.path}>
                                                                {page.path === '/' ? 'Beranda' : page.path}
                                                            </span>
                                                        </span>
                                                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                                            <strong className="font-semibold text-foreground">{views.toLocaleString('id-ID')}</strong> ({sharePct}%)
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 transition-all duration-500"
                                                            style={{ width: `${widthPercent}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-10 text-center text-muted-foreground">
                                        <Activity className="mb-3 size-10 opacity-20" />
                                        <p className="text-sm">Belum ada data halaman populer.</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Kolom Kiri: Chart Kunjungan & Grafik Demografi */}
                    <div className="order-1 flex min-w-0 flex-col items-stretch gap-5 lg:col-span-2 sm:gap-6">
                        {/* Chart 1: Kunjungan Halaman */}
                        <Card className="min-w-0 overflow-hidden">
                            <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 pb-4">
                                <div className="rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 p-2 text-white shadow-sm">
                                    <Activity className="size-4" />
                                </div>
                                <div className="min-w-0">
                                    <CardTitle className="text-base font-semibold">Trafik Kunjungan</CardTitle>
                                    <p className="truncate text-xs text-muted-foreground">Periode: {filterLabel}</p>
                                </div>
                            </CardHeader>
                            <CardContent className="min-w-0 pt-5">
                                <TrafficChart data={dailyVisits} />
                            </CardContent>
                        </Card>

                        {/* Chart 2: Data Device & Detail Browser */}
                        <Card className="flex min-w-0 flex-1 flex-col overflow-hidden">
                            <CardHeader className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex flex-row items-center gap-2.5 min-w-0">
                                    <div className="rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 p-2 text-white shadow-sm">
                                        <MonitorPlay className="size-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <CardTitle className="text-base font-semibold">Demografi Pengunjung</CardTitle>
                                        <p className="truncate text-xs text-muted-foreground">Distribusi perangkat & browser</p>
                                    </div>
                                </div>
                                <div className="bg-muted inline-flex h-9 w-full items-center justify-center rounded-lg p-1 sm:w-auto shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('device')}
                                        className={cn(
                                            'inline-flex flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors sm:flex-none',
                                            activeTab === 'device' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        Perangkat
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('browser')}
                                        className={cn(
                                            'inline-flex flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors sm:flex-none',
                                            activeTab === 'browser' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        Browser
                                    </button>
                                </div>
                            </CardHeader>
                            <CardContent className="min-w-0 grow pt-5">
                                {activeTab === 'device' ? (
                                    <DeviceChart data={dailyVisits} />
                                ) : (
                                    <BrowserChart data={browserStats} />
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Content & Audio Analytics */}
                <div className="grid min-w-0 gap-5 lg:grid-cols-2 sm:gap-6">
                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/60 pb-4">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 p-2 text-white shadow-sm">
                                    <Headphones className="size-4" />
                                </div>
                                <div className="min-w-0">
                                    <CardTitle className="text-base font-semibold">Rekaman Audio Populer</CardTitle>
                                    <p className="truncate text-xs text-muted-foreground">
                                        Total {(stats.totalAudioPlays ?? 0).toLocaleString('id-ID')} pemutaran audio tercatat
                                    </p>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-4">
                            {topRecordings.length > 0 ? (
                                <div className="space-y-3">
                                    {topRecordings.map((rec, i) => {
                                        const maxPlay = Math.max(...topRecordings.map((r) => r.play_count), 1);
                                        const pct = rec.play_count > 0 ? (rec.play_count / maxPlay) * 100 : 0;
                                        return (
                                            <div key={rec.id} className="space-y-1">
                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="flex min-w-0 items-center gap-2">
                                                        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                                            {i + 1}
                                                        </span>
                                                        <span className="truncate font-medium" title={rec.title}>
                                                            {rec.title}
                                                        </span>
                                                    </span>
                                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                                        <strong className="text-foreground">{rec.play_count.toLocaleString('id-ID')}</strong> play
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="py-10 text-center text-sm text-muted-foreground">
                                    Belum ada data pemutaran audio rekaman.
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 pb-4">
                            <div className="rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 p-2 text-white shadow-sm">
                                <FolderTree className="size-4" />
                            </div>
                            <div className="min-w-0">
                                <CardTitle className="text-base font-semibold">Distribusi Artikel per Kategori</CardTitle>
                                <p className="truncate text-xs text-muted-foreground">Jumlah artikel terpublikasi per topik kajian</p>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-4">
                            {categoryStats.length > 0 ? (
                                <div className="space-y-3">
                                    {categoryStats.map((cat) => {
                                        const maxCat = Math.max(...categoryStats.map((c) => c.posts_count), 1);
                                        const pct = (cat.posts_count / maxCat) * 100;
                                        return (
                                            <div key={cat.id} className="space-y-1">
                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span className="truncate font-medium">{cat.name}</span>
                                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                                        <strong className="text-foreground">{cat.posts_count.toLocaleString('id-ID')}</strong> artikel
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="py-10 text-center text-sm text-muted-foreground">
                                    Belum ada kategori artikel.
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Visitor Data Table */}
                <Card className="flex min-w-0 flex-col overflow-hidden">
                    <CardHeader className="flex flex-col gap-2 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="rounded-lg bg-gradient-to-br from-orange-500 to-red-600 p-2 text-white shadow-sm">
                                <Users className="size-4" />
                            </div>
                            <div className="min-w-0">
                                <CardTitle className="text-base font-semibold">Tabel Kunjungan Detail</CardTitle>
                                <p className="truncate text-xs text-muted-foreground">Menampilkan detail history setiap pengunjung</p>
                            </div>
                        </div>
                        <div className="text-xs tabular-nums text-muted-foreground shrink-0">
                            Menampilkan {recentVisits.from || 0} - {recentVisits.to || 0} dari {recentVisits.total} data
                        </div>
                    </CardHeader>
                    <CardContent className="overflow-x-auto p-0">
                        <Table className="min-w-[720px]">
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[180px]">Waktu</TableHead>
                                    <TableHead>Pengunjung</TableHead>
                                    <TableHead>URL</TableHead>
                                    <TableHead>Referer</TableHead>
                                    <TableHead className="w-[300px]">User Agent</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentVisits.data.length > 0 ? (
                                    recentVisits.data.map((visit) => (
                                        <TableRow key={visit.id}>
                                            <TableCell className="font-medium">
                                                <div className="flex flex-col">
                                                    <span>{format(new Date(visit.created_at), 'dd MMM yyyy, HH:mm')}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatDistanceToNow(new Date(visit.created_at), { addSuffix: true, locale: id })}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                                                        {visit.user ? visit.user.name : visit.ip_address}
                                                    </span>
                                                    {visit.user && (
                                                        <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-700 text-[10px] font-bold dark:bg-blue-900/50 dark:text-blue-400">
                                                            User
                                                        </span>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="max-w-[250px] truncate" title={visit.url}>
                                                    {new URL(visit.url).pathname}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {visit.referer ? (
                                                    <div className="max-w-[200px] truncate whitespace-nowrap text-xs text-muted-foreground" title={visit.referer}>
                                                        {visit.referer.length > 30 ? visit.referer.substring(0, 60) + '...' : visit.referer}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground opacity-50">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="max-w-[280px] text-xs text-muted-foreground truncate" title={visit.user_agent}>
                                                    {visit.user_agent.split(' ').slice(0, 3).join(' ')}...
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            Tidak ada data kunjungan pada rentang tanggal ini.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>

                        {/* Pagination Component */}
                        {recentVisits.last_page > 1 && (
                            <div className="py-4 border-t px-6">
                                <Pagination>
                                    <PaginationContent>
                                        {recentVisits.links.map((link, i) => {
                                            // Handling previous and next links
                                            let label = link.label;
                                            if (label.includes('&laquo;')) {
                                                label = 'Previous';
                                            } else if (label.includes('&raquo;')) {
                                                label = 'Next';
                                            }

                                            if (!link.url) {
                                                return (
                                                    <PaginationItem key={i}>
                                                        <span className="px-3 py-2 text-sm text-slate-400 opacity-50 cursor-not-allowed">
                                                            {label === 'Previous' ? '« Prev' : (label === 'Next' ? 'Next »' : label)}
                                                        </span>
                                                    </PaginationItem>
                                                );
                                            }

                                            // Determine component for Prev/Next/Ellipsis/Number
                                            if (label === 'Previous') {
                                                return (
                                                    <PaginationItem key={i}>
                                                        <PaginationPrevious
                                                            href={link.url}
                                                            onClick={(e) => { e.preventDefault(); router.get(link.url as string, {}, { preserveScroll: true }); }}
                                                        />
                                                    </PaginationItem>
                                                );
                                            }

                                            if (label === 'Next') {
                                                return (
                                                    <PaginationItem key={i}>
                                                        <PaginationNext
                                                            href={link.url}
                                                            onClick={(e) => { e.preventDefault(); router.get(link.url as string, {}, { preserveScroll: true }); }}
                                                        />
                                                    </PaginationItem>
                                                );
                                            }
                                            
                                            if (label === '...') {
                                                return (
                                                    <PaginationItem key={i}>
                                                        <PaginationEllipsis />
                                                    </PaginationItem>
                                                );
                                            }

                                            return (
                                                <PaginationItem key={i}>
                                                    <PaginationLink
                                                        href={link.url}
                                                        isActive={link.active}
                                                        onClick={(e) => { e.preventDefault(); router.get(link.url as string, {}, { preserveScroll: true }); }}
                                                    >
                                                        {label}
                                                    </PaginationLink>
                                                </PaginationItem>
                                            );
                                        })}
                                    </PaginationContent>
                                </Pagination>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
