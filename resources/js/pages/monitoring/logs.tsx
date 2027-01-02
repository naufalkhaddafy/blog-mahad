import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Download,
    FileText,
    Info,
    RefreshCw,
    Search,
    Server,
    ShieldAlert,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface LogFileInfo {
    name: string;
    size: number;
    modified: string;
}

interface LogsProps {
    logs: string[];
    recordLogs?: string[];
    logFiles?: LogFileInfo[];
    activeFile?: string;
    activeLevel?: string;
    activeSearch?: string;
    levelCounts?: Record<string, number>;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
    {
        title: 'System Logs',
        href: '/log',
    },
];

const formatBytes = (bytes: number) => {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
    return `${(bytes / 1073741824).toFixed(2)} GB`;
};

const detectLevel = (line: string): 'error' | 'warning' | 'info' | 'debug' | 'other' => {
    if (/\.(ERROR|CRITICAL|ALERT|EMERGENCY):/i.test(line)) return 'error';
    if (/\.WARNING:/i.test(line)) return 'warning';
    if (/\.INFO:/i.test(line)) return 'info';
    if (/\.DEBUG:/i.test(line)) return 'debug';
    return 'other';
};

export default function Logs({
    logs,
    recordLogs = [],
    logFiles = [],
    activeFile = 'laravel.log',
    activeLevel = 'all',
    activeSearch = '',
    levelCounts = {},
}: LogsProps) {
    const [tab, setTab] = useState<'system' | 'ffmpeg'>('system');
    const [file, setFile] = useState(activeFile);
    const [level, setLevel] = useState(activeLevel);
    const [search, setSearch] = useState(activeSearch);
    const [autoRefresh, setAutoRefresh] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        setFile(activeFile);
    }, [activeFile]);

    useEffect(() => {
        setLevel(activeLevel);
    }, [activeLevel]);

    const applyFilters = (nextFile = file, nextLevel = level, nextSearch = search) => {
        setRefreshing(true);
        router.get(
            '/log',
            {
                file: nextFile || undefined,
                level: nextLevel !== 'all' ? nextLevel : undefined,
                search: nextSearch.trim() || undefined,
            },
            {
                preserveScroll: true,
                preserveState: true,
                replace: true,
                onFinish: () => setRefreshing(false),
            },
        );
    };

    useEffect(() => {
        if (!autoRefresh) return;
        const id = setInterval(() => {
            router.reload({
                only: ['logs', 'recordLogs', 'logFiles', 'levelCounts'],
            });
        }, 10000);
        return () => clearInterval(id);
    }, [autoRefresh]);

    const filteredLocalLogs = useMemo(() => {
        const q = search.trim().toLowerCase();
        return logs.filter((line) => {
            if (level !== 'all' && detectLevel(line) !== level) return false;
            if (q && !line.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [logs, level, search]);

    const levels = [
        { key: 'all', label: 'Semua', count: logs.length, icon: FileText },
        { key: 'error', label: 'Error', count: levelCounts.error ?? 0, icon: ShieldAlert },
        { key: 'warning', label: 'Warning', count: levelCounts.warning ?? 0, icon: AlertTriangle },
        { key: 'info', label: 'Info', count: levelCounts.info ?? 0, icon: Info },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="System Logs" />

            <div className="flex min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">System Logs</h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau log Laravel harian (rotasi 14 hari) dan log proses perekaman FFmpeg.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                            type="button"
                            variant={autoRefresh ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setAutoRefresh((v) => !v)}
                            className="h-9 gap-1.5"
                        >
                            <RefreshCw className={cn('size-3.5', autoRefresh && 'animate-spin')} />
                            {autoRefresh ? 'Auto: 10s' : 'Auto Refresh'}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={refreshing}
                            onClick={() => applyFilters()}
                            className="h-9 gap-1.5"
                        >
                            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
                            Refresh
                        </Button>
                        {activeFile && (
                            <Button variant="outline" size="sm" className="h-9 gap-1.5" asChild>
                                <a href={`/log/download?file=${encodeURIComponent(activeFile)}`}>
                                    <Download className="size-3.5" /> Download
                                </a>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Tab switch + toolbar */}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="inline-flex w-fit items-center rounded-lg bg-muted p-1">
                        <button
                            type="button"
                            onClick={() => setTab('system')}
                            className={cn(
                                'cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                                tab === 'system' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            Log Laravel ({logs.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('ffmpeg')}
                            className={cn(
                                'cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                                tab === 'ffmpeg' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            Log FFmpeg ({recordLogs.length})
                        </button>
                    </div>

                    {tab === 'system' && (
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                            {logFiles.length > 0 && (
                                <select
                                    value={file}
                                    onChange={(e) => {
                                        setFile(e.target.value);
                                        applyFilters(e.target.value, level, search);
                                    }}
                                    className="h-9 rounded-md border bg-background px-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring"
                                >
                                    {logFiles.map((lf) => (
                                        <option key={lf.name} value={lf.name}>
                                            {lf.name} ({formatBytes(lf.size)})
                                        </option>
                                    ))}
                                </select>
                            )}

                            <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters(file, level, search)}
                                    placeholder="Filter kata kunci..."
                                    className="h-9 pl-8 pr-8 text-xs"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            applyFilters(file, level, '');
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {tab === 'system' && (
                    <>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {levels.map((lv) => {
                                const Icon = lv.icon;
                                const isActive = level === lv.key;
                                return (
                                    <button
                                        key={lv.key}
                                        type="button"
                                        onClick={() => {
                                            setLevel(lv.key);
                                            applyFilters(file, lv.key, search);
                                        }}
                                        className={cn(
                                            'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                                            isActive
                                                ? lv.key === 'error'
                                                    ? 'border-red-600 bg-red-600 text-white'
                                                    : lv.key === 'warning'
                                                      ? 'border-amber-500 bg-amber-500 text-white'
                                                      : 'border-primary bg-primary text-primary-foreground'
                                                : 'border-border bg-card text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        <Icon className="size-3" />
                                        {lv.label}
                                        <span className="tabular-nums opacity-80">({lv.count})</span>
                                    </button>
                                );
                            })}
                        </div>

                        <Card className="min-w-0 overflow-hidden">
                            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b bg-slate-900 py-3 text-white">
                                <div className="flex min-w-0 items-center gap-2">
                                    <Server className="size-4 shrink-0 text-emerald-400" />
                                    <div className="min-w-0">
                                        <CardTitle className="truncate font-mono text-xs font-semibold sm:text-sm">
                                            storage/logs/{activeFile}
                                        </CardTitle>
                                    </div>
                                </div>
                                <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
                                    {filteredLocalLogs.length} baris
                                </Badge>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="max-h-[68vh] overflow-auto bg-[#0D1117] p-3 font-mono text-[11px] leading-relaxed text-[#E6EDF3] sm:p-4 sm:text-xs">
                                    {filteredLocalLogs.length > 0 ? (
                                        filteredLocalLogs.map((line, i) => {
                                            const lv = detectLevel(line);
                                            return (
                                                <div
                                                    key={i}
                                                    className={cn(
                                                        'whitespace-pre-wrap break-all border-b border-slate-800/50 px-2 py-1.5 transition-colors hover:bg-slate-800/40',
                                                        lv === 'error' && 'border-l-2 border-l-red-500 bg-red-500/10 text-red-200',
                                                        lv === 'warning' && 'border-l-2 border-l-amber-500 bg-amber-500/10 text-amber-100',
                                                        lv === 'info' && 'text-slate-200',
                                                        lv === 'debug' && 'text-slate-400',
                                                    )}
                                                >
                                                    {line}
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="py-12 text-center text-slate-500">
                                            Tidak ada baris log yang cocok dengan filter saat ini.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </>
                )}

                {tab === 'ffmpeg' && (
                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader className="flex flex-row items-center gap-2 border-b bg-slate-900 py-3 text-white">
                            <Server className="size-4 shrink-0 text-blue-400" />
                            <CardTitle className="truncate font-mono text-xs font-semibold sm:text-sm">
                                storage/logs/ffmpeg-*.log
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="max-h-[68vh] overflow-auto bg-[#0D1117] p-3 font-mono text-[11px] leading-relaxed text-[#E6EDF3] sm:p-4 sm:text-xs">
                                {recordLogs.length > 0 ? (
                                    recordLogs.map((line, i) => (
                                        <div
                                            key={i}
                                            className={cn(
                                                'whitespace-pre-wrap break-all border-b border-slate-800/50 py-1 hover:bg-slate-800/30',
                                                line.startsWith('===') && 'mt-2 font-bold text-blue-300',
                                            )}
                                        >
                                            {line}
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-12 text-center text-slate-500">
                                        Belum ada log perekaman ffmpeg.
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
