import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Database,
    HardDrive,
    HeartPulse,
    Radio,
    RefreshCw,
    Send,
    Server,
    Trash2,
    Webhook,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface ServiceCheck {
    key: string;
    label: string;
    ok: boolean;
    latency_ms: number | null;
    detail: string;
}

interface DiskInfo {
    total_bytes: number;
    free_bytes: number;
    recordings_bytes: number;
    logs_bytes: number;
    backups_bytes: number;
}

interface AudioAudit {
    orphan_count: number;
    orphan_bytes: number;
    orphan_paths: string[];
    missing_count: number;
    missing_rows: Array<{ id: number; title: string; file_path: string }>;
}

interface SystemHealthProps {
    checks: ServiceCheck[];
    disk: DiskInfo;
    audioAudit?: AudioAudit;
    phpVersion: string;
    laravelVersion: string;
    appVersion: string;
    logStack: string;
    cacheStore: string;
    queueConnection: string;
    webhookConfigured: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Status Layanan', href: '/system-health' },
];

const formatBytes = (bytes: number) => {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
    return `${(bytes / 1073741824).toFixed(2)} GB`;
};

const iconMap: Record<string, any> = {
    database: Database,
    redis: Server,
    reverb: Radio,
    ssr: Server,
    queue: HeartPulse,
    failed_jobs: AlertTriangle,
};

export default function SystemHealth({
    checks,
    disk,
    audioAudit,
    phpVersion,
    laravelVersion,
    appVersion,
    logStack,
    cacheStore,
    queueConnection,
    webhookConfigured,
}: SystemHealthProps) {
    const [refreshing, setRefreshing] = useState(false);
    const [clearing, setClearing] = useState(false);
    const [testingWebhook, setTestingWebhook] = useState(false);
    const [cleaningMode, setCleaningMode] = useState<'orphans' | 'missing' | null>(null);

    const handleCleanupAudio = (mode: 'orphans' | 'missing') => {
        const msg =
            mode === 'orphans'
                ? 'Hapus semua file MP3 yatim yang tidak tercatat di database?'
                : 'Hapus semua baris rekaman di database yang file fisiknya sudah tidak ada?';
        if (!confirm(msg)) return;
        setCleaningMode(mode);
        router.post(
            '/system-health/cleanup-audio',
            { mode },
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Pembersihan penyimpanan audio selesai'),
                onError: () => toast.error('Gagal membersihkan penyimpanan audio'),
                onFinish: () => setCleaningMode(null),
            },
        );
    };

    const okCount = checks.filter((c) => c.ok).length;
    const usedBytes = Math.max(0, disk.total_bytes - disk.free_bytes);
    const usedPct = disk.total_bytes > 0 ? Math.min(100, Math.round((usedBytes / disk.total_bytes) * 100)) : 0;

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            only: ['checks', 'disk', 'audioAudit'],
            onFinish: () => setRefreshing(false),
        });
    };

    const handleClearCache = () => {
        setClearing(true);
        router.post(
            '/system-health/clear-cache',
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Cache publik berhasil dibersihkan'),
                onError: () => toast.error('Gagal membersihkan cache'),
                onFinish: () => setClearing(false),
            },
        );
    };

    const handleTestWebhook = () => {
        setTestingWebhook(true);
        router.post(
            '/system-health/test-webhook',
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Tes webhook n8n dikirim'),
                onError: () => toast.error('Gagal mengirim tes webhook'),
                onFinish: () => setTestingWebhook(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Status Layanan & Cache" />

            <div className="flex min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Status Layanan &amp; Cache</h1>
                            <Badge
                                variant="outline"
                                className={cn(
                                    'text-xs font-medium',
                                    okCount === checks.length
                                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                        : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
                                )}
                            >
                                {okCount}/{checks.length} Sehat
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Pantau konektivitas stack produksi, penggunaan disk, dan kelola cache publik.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing} className="gap-1.5">
                            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
                            Cek Ulang
                        </Button>
                    </div>
                </div>

                {/* Service checks grid */}
                <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {checks.map((chk) => {
                        const Icon = iconMap[chk.key] ?? Server;
                        return (
                            <Card
                                key={chk.key}
                                className={cn(
                                    'min-w-0 overflow-hidden',
                                    chk.ok ? 'border-border' : 'border-red-500/50 bg-red-500/5',
                                )}
                            >
                                <CardContent className="flex items-start gap-3 p-4">
                                    <div
                                        className={cn(
                                            'flex size-10 shrink-0 items-center justify-center rounded-xl',
                                            chk.ok
                                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                                : 'bg-red-500/15 text-red-600 dark:text-red-400',
                                        )}
                                    >
                                        <Icon className="size-5" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="truncate text-sm font-semibold">{chk.label}</p>
                                            {chk.ok ? (
                                                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                                            ) : (
                                                <XCircle className="size-4 shrink-0 text-red-500" />
                                            )}
                                        </div>
                                        <p className="break-words text-xs text-muted-foreground">{chk.detail}</p>
                                        {chk.latency_ms !== null && (
                                            <p className="font-mono text-[11px] tabular-nums text-muted-foreground/80">
                                                Latency: {chk.latency_ms} ms
                                            </p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Disk + Environment + Quick Actions */}
                <div className="grid min-w-0 gap-5 lg:grid-cols-12">
                    <Card className="min-w-0 overflow-hidden lg:col-span-7">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <HardDrive className="size-4 text-primary" />
                                Penggunaan Penyimpanan
                            </CardTitle>
                            <CardDescription>Rincian pemakaian disk server untuk media, rekaman, log, dan backup</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-medium">Total Disk Terpakai</span>
                                    <span className="tabular-nums text-muted-foreground">
                                        <strong className="text-foreground">{formatBytes(usedBytes)}</strong> / {formatBytes(disk.total_bytes)} ({usedPct}%)
                                    </span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                        className={cn(
                                            'h-full rounded-full transition-all',
                                            usedPct >= 85 ? 'bg-red-500' : usedPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500',
                                        )}
                                        style={{ width: `${usedPct}%` }}
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Sisa tersedia: <strong className="text-foreground">{formatBytes(disk.free_bytes)}</strong>
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-3">
                                <div className="rounded-lg border bg-muted/40 p-3">
                                    <p className="text-[11px] text-muted-foreground">Audio Rekaman</p>
                                    <p className="mt-0.5 text-base font-bold tabular-nums">{formatBytes(disk.recordings_bytes)}</p>
                                </div>
                                <div className="rounded-lg border bg-muted/40 p-3">
                                    <p className="text-[11px] text-muted-foreground">File Log</p>
                                    <p className="mt-0.5 text-base font-bold tabular-nums">{formatBytes(disk.logs_bytes)}</p>
                                </div>
                                <div className="rounded-lg border bg-muted/40 p-3">
                                    <p className="text-[11px] text-muted-foreground">Arsip Backup</p>
                                    <p className="mt-0.5 text-base font-bold tabular-nums">{formatBytes(disk.backups_bytes)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 overflow-hidden lg:col-span-5">
                        <CardHeader>
                            <CardTitle className="text-base">Aksi &amp; Info Runtime</CardTitle>
                            <CardDescription>Kontrol cache dan informasi konfigurasi aktif</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-2.5 text-xs">
                                <div className="rounded-lg border px-3 py-2">
                                    <p className="text-muted-foreground">Versi App</p>
                                    <p className="font-mono font-semibold">{appVersion}</p>
                                </div>
                                <div className="rounded-lg border px-3 py-2">
                                    <p className="text-muted-foreground">PHP / Laravel</p>
                                    <p className="font-mono font-semibold">{phpVersion} / {laravelVersion}</p>
                                </div>
                                <div className="rounded-lg border px-3 py-2">
                                    <p className="text-muted-foreground">Cache / Queue</p>
                                    <p className="font-mono font-semibold">{cacheStore} / {queueConnection}</p>
                                </div>
                                <div className="rounded-lg border px-3 py-2">
                                    <p className="text-muted-foreground">Log Stack</p>
                                    <p className="font-mono font-semibold">{logStack}</p>
                                </div>
                            </div>

                            <div className="space-y-2 border-t pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full justify-start gap-2"
                                    disabled={clearing}
                                    onClick={handleClearCache}
                                >
                                    <Trash2 className="size-4 text-primary" />
                                    {clearing ? 'Membersihkan Cache...' : 'Bersihkan Public Cache & View'}
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full justify-start gap-2"
                                    disabled={testingWebhook || !webhookConfigured}
                                    onClick={handleTestWebhook}
                                >
                                    <Webhook className="size-4 text-primary" />
                                    {webhookConfigured
                                        ? testingWebhook
                                            ? 'Mengirim Tes Webhook...'
                                            : 'Test Webhook n8n'
                                        : 'Webhook n8n Belum Diset'}
                                    {webhookConfigured && <Send className="ml-auto size-3.5 text-muted-foreground" />}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {audioAudit && (
                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <HardDrive className="size-4 text-primary" />
                                Audit Penyimpanan Audio
                            </CardTitle>
                            <CardDescription>
                                Mendeteksi file MP3 yatim (tidak tercatat di DB) dan baris rekaman DB yang file fisiknya hilang.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-3 rounded-lg border p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-semibold">File Audio Yatim (Disk)</p>
                                        <p className="text-xs text-muted-foreground">
                                            {audioAudit.orphan_count} file • {formatBytes(audioAudit.orphan_bytes)}
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={audioAudit.orphan_count > 0 ? 'destructive' : 'outline'}
                                        disabled={audioAudit.orphan_count === 0 || cleaningMode !== null}
                                        onClick={() => handleCleanupAudio('orphans')}
                                    >
                                        {cleaningMode === 'orphans' ? 'Menghapus...' : 'Bersihkan'}
                                    </Button>
                                </div>
                                {audioAudit.orphan_count > 0 ? (
                                    <ul className="max-h-28 space-y-1 overflow-y-auto rounded border bg-muted/40 p-2 font-mono text-[11px]">
                                        {audioAudit.orphan_paths.slice(0, 10).map((p) => (
                                            <li key={p} className="truncate">{p}</li>
                                        ))}
                                        {audioAudit.orphan_count > 10 && (
                                            <li className="text-muted-foreground">
                                                ...dan {audioAudit.orphan_count - 10} file lainnya
                                            </li>
                                        )}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                                        Bersih — tidak ada file yatim.
                                    </p>
                                )}
                            </div>

                            <div className="space-y-3 rounded-lg border p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-semibold">Baris DB Tanpa File</p>
                                        <p className="text-xs text-muted-foreground">
                                            {audioAudit.missing_count} rekaman
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={audioAudit.missing_count > 0 ? 'destructive' : 'outline'}
                                        disabled={audioAudit.missing_count === 0 || cleaningMode !== null}
                                        onClick={() => handleCleanupAudio('missing')}
                                    >
                                        {cleaningMode === 'missing' ? 'Menghapus...' : 'Bersihkan'}
                                    </Button>
                                </div>
                                {audioAudit.missing_count > 0 ? (
                                    <ul className="max-h-28 space-y-1 overflow-y-auto rounded border bg-muted/40 p-2 text-[11px]">
                                        {audioAudit.missing_rows.slice(0, 10).map((r) => (
                                            <li key={r.id} className="truncate">
                                                #{r.id} — {r.title}
                                            </li>
                                        ))}
                                        {audioAudit.missing_count > 10 && (
                                            <li className="text-muted-foreground">
                                                ...dan {audioAudit.missing_count - 10} rekaman lainnya
                                            </li>
                                        )}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                                        Bersih — semua baris DB punya file audio.
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
