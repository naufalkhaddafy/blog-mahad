import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Archive,
    CheckCircle2,
    Database,
    DatabaseBackup,
    Download,
    HardDriveUpload,
    Image,
    Loader2,
    Plus,
    RefreshCw,
    RotateCcw,
    ShieldAlert,
    Trash2,
    Upload,
    X,
    XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Backup & Restore', href: '/backup' },
];

interface BackupItem {
    folder: string;
    format: 'tar.gz' | 'legacy';
    created_at: string | null;
    has_archive: boolean;
    has_database: boolean;
    has_images: boolean;
    include_recordings?: boolean;
    archive_size: number;
    database_size: number;
    images_size: number;
    db_name: string;
}

interface BackupJobStatus {
    status: 'queued' | 'running' | 'completed' | 'failed';
    step: string;
    include_recordings?: boolean;
    started_at?: string | null;
    finished_at?: string | null;
    file_name?: string | null;
    size_bytes?: number;
    error?: string | null;
}

function formatFileSize(bytes: number): string {
    if (!bytes || bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(dateStr: string | null): string {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

export default function BackupIndex({
    backups,
    activeJob = null,
}: {
    backups: BackupItem[];
    activeJob?: BackupJobStatus | null;
}) {
    const [creating, setCreating] = useState(false);
    const [job, setJob] = useState<BackupJobStatus | null>(activeJob);
    const [dismissedAt, setDismissedAt] = useState<string | null>(null);
    const [includeRecordings, setIncludeRecordings] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        setJob(activeJob);
    }, [activeJob]);

    const isJobActive = job?.status === 'queued' || job?.status === 'running';

    // Poll background backup status gently only while queued/running
    useEffect(() => {
        if (!isJobActive) return;

        const interval = setInterval(async () => {
            try {
                const res = await fetch('/backup/status', {
                    headers: { Accept: 'application/json' },
                });
                if (!res.ok) return;
                const data = await res.json();
                const next = data.job as BackupJobStatus | null;
                if (!next) return;
                setJob(next);

                if (next.status === 'completed') {
                    toast.success(`Backup selesai: ${next.file_name} (${formatFileSize(next.size_bytes ?? 0)})`);
                    router.reload({ only: ['backups', 'activeJob'] });
                } else if (next.status === 'failed') {
                    toast.error(next.error || 'Backup gagal dijalankan.');
                }
            } catch {
                // Ignore transient network errors
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [isJobActive]);

    // Direct restore from list
    const [restoreTarget, setRestoreTarget] = useState<string | null>(null);
    const [restoringExisting, setRestoringExisting] = useState(false);

    // Upload restore states
    const [restoreArchiveOpen, setRestoreArchiveOpen] = useState(false);
    const [restoreDbOpen, setRestoreDbOpen] = useState(false);
    const [restoreImgOpen, setRestoreImgOpen] = useState(false);
    const [restoringArchive, setRestoringArchive] = useState(false);
    const [restoringDb, setRestoringDb] = useState(false);
    const [restoringImg, setRestoringImg] = useState(false);

    const archiveFileRef = useRef<HTMLInputElement>(null);
    const dbFileRef = useRef<HTMLInputElement>(null);
    const imgFileRef = useRef<HTMLInputElement>(null);

    const [archiveFile, setArchiveFile] = useState<File | null>(null);
    const [dbFile, setDbFile] = useState<File | null>(null);
    const [imgFile, setImgFile] = useState<File | null>(null);

    const handleCreateBackup = () => {
        setCreating(true);
        setDismissedAt(null);
        router.post(
            '/backup/create',
            { include_recordings: includeRecordings },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Backup berjalan di latar belakang. Anda bebas berpindah halaman.');
                    router.reload({ only: ['activeJob'] });
                },
                onError: () => toast.error('Gagal memulai backup.'),
                onFinish: () => setCreating(false),
            },
        );
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/backup/${encodeURIComponent(deleteTarget)}`, {
            onSuccess: () => {
                toast.success('Backup berhasil dihapus!');
                setDeleteTarget(null);
            },
            onError: () => toast.error('Gagal menghapus backup.'),
            onFinish: () => setDeleting(false),
        });
    };

    const handleRestoreExisting = () => {
        if (!restoreTarget) return;
        setRestoringExisting(true);
        router.post(
            `/backup/restore-existing/${encodeURIComponent(restoreTarget)}`,
            {},
            {
                onSuccess: () => {
                    toast.success('Backup berhasil di-restore!');
                    setRestoreTarget(null);
                },
                onError: () => toast.error('Gagal restore dari backup.'),
                onFinish: () => setRestoringExisting(false),
            },
        );
    };

    const handleRestoreArchive = () => {
        if (!archiveFile) return;
        setRestoringArchive(true);
        const formData = new FormData();
        formData.append('archive_file', archiveFile);
        router.post('/backup/restore-archive', formData, {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Backup .tar.gz berhasil di-restore!');
                setRestoreArchiveOpen(false);
                setArchiveFile(null);
                if (archiveFileRef.current) archiveFileRef.current.value = '';
            },
            onError: () => toast.error('Gagal restore arsip .tar.gz.'),
            onFinish: () => setRestoringArchive(false),
        });
    };

    const handleRestoreDb = () => {
        if (!dbFile) return;
        setRestoringDb(true);
        const formData = new FormData();
        formData.append('sql_file', dbFile);
        router.post('/backup/restore-database', formData, {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Database berhasil di-restore!');
                setRestoreDbOpen(false);
                setDbFile(null);
                if (dbFileRef.current) dbFileRef.current.value = '';
            },
            onError: () => toast.error('Gagal restore database.'),
            onFinish: () => setRestoringDb(false),
        });
    };

    const handleRestoreImg = () => {
        if (!imgFile) return;
        setRestoringImg(true);
        const formData = new FormData();
        formData.append('zip_file', imgFile);
        router.post('/backup/restore-images', formData, {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Media berhasil di-restore!');
                setRestoreImgOpen(false);
                setImgFile(null);
                if (imgFileRef.current) imgFileRef.current.value = '';
            },
            onError: () => toast.error('Gagal restore media.'),
            onFinish: () => setRestoringImg(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Backup & Restore" />

            <div className="flex min-w-0 flex-col gap-6 overflow-x-clip p-4 sm:p-6">
                {/* Hero Header */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-cyan-900 p-5 text-white shadow-lg sm:rounded-3xl sm:p-8">
                    <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                                    <DatabaseBackup className="size-7" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Backup &amp; Restore</h1>
                                    <Badge className="mt-1 bg-white/15 font-mono text-[10px] text-emerald-100 hover:bg-white/20">
                                        Format terkompresi: .tar.gz
                                    </Badge>
                                </div>
                            </div>
                            <p className="max-w-xl text-sm text-emerald-100/80">
                                Database dan media dikemas menjadi satu arsip <strong>.tar.gz</strong> terkompresi dan bisa di-restore langsung dari format yang sama.
                            </p>
                        </div>

                        <div className="flex shrink-0 flex-col items-start gap-2.5 sm:items-end">
                            <Button
                                onClick={handleCreateBackup}
                                disabled={creating || isJobActive}
                                className="w-full cursor-pointer gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-emerald-900 shadow-lg transition-all hover:bg-emerald-50 hover:shadow-xl disabled:opacity-70 sm:w-auto"
                                size="lg"
                            >
                                {creating || isJobActive ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        {isJobActive ? 'Sedang Berjalan...' : 'Memulai...'}
                                    </>
                                ) : (
                                    <>
                                        <Plus className="size-4" />
                                        Buat Backup (.tar.gz)
                                    </>
                                )}
                            </Button>

                            <label className="flex cursor-pointer items-center gap-2 text-xs text-emerald-100/90">
                                <Checkbox
                                    checked={includeRecordings}
                                    onCheckedChange={(v) => setIncludeRecordings(Boolean(v))}
                                    className="border-white/50 data-[state=checked]:bg-white data-[state=checked]:text-emerald-900"
                                />
                                Sertakan folder audio rekaman (ukuran lebih besar)
                            </label>
                        </div>
                    </div>
                    <div className="absolute -right-20 -top-20 size-72 rounded-full bg-teal-400/10 blur-3xl" />
                    <div className="absolute -bottom-20 -left-20 size-72 rounded-full bg-emerald-400/10 blur-3xl" />
                </div>

                {/* Background Job Status Banner */}
                {job && job.finished_at !== dismissedAt && (
                    <Card
                        className={
                            isJobActive
                                ? 'border-blue-500/40 bg-blue-500/5'
                                : job.status === 'completed'
                                  ? 'border-emerald-500/40 bg-emerald-500/5'
                                  : 'border-red-500/40 bg-red-500/5'
                        }
                    >
                        <CardContent className="flex items-start gap-3 p-4">
                            {isJobActive ? (
                                <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
                            ) : job.status === 'completed' ? (
                                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                                <XCircle className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400" />
                            )}
                            <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="text-sm font-semibold">
                                    {isJobActive
                                        ? `Backup berjalan di latar belakang: ${job.step}`
                                        : job.status === 'completed'
                                          ? `Backup selesai: ${job.file_name}`
                                          : 'Backup gagal dijalankan'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {isJobActive
                                        ? 'Anda bebas berpindah ke halaman lain. Proses tetap berjalan di queue worker.'
                                        : job.status === 'completed'
                                          ? `Ukuran arsip terkompresi: ${formatFileSize(job.size_bytes ?? 0)}`
                                          : job.error || 'Periksa System Logs untuk detail error.'}
                                </p>
                            </div>
                            {!isJobActive && (
                                <button
                                    type="button"
                                    onClick={() => setDismissedAt(job.finished_at ?? 'dismissed')}
                                    className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
                                    aria-label="Tutup status backup"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Backup List */}
                <div className="space-y-3">
                    <Heading title="Daftar Backup" description={`${backups.length} backup tersedia`} />

                    {backups.length > 0 ? (
                        <Card className="overflow-hidden border shadow-xs">
                            <CardContent className="overflow-x-auto p-0">
                                <Table className="min-w-[680px]">
                                    <TableHeader>
                                        <TableRow className="bg-muted/50">
                                            <TableHead className="font-semibold">Nama Arsip</TableHead>
                                            <TableHead className="font-semibold">Tanggal</TableHead>
                                            <TableHead className="font-semibold">Isi</TableHead>
                                            <TableHead className="font-semibold">Ukuran</TableHead>
                                            <TableHead className="text-right font-semibold">Aksi</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {backups.map((backup) => (
                                            <TableRow key={backup.folder} className="group transition-colors hover:bg-muted/30">
                                                <TableCell>
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 p-1.5 text-white shadow-sm">
                                                            <Archive className="size-3.5" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="truncate font-mono text-xs font-semibold sm:text-sm">
                                                                {backup.folder}
                                                            </p>
                                                            <p className="text-[11px] text-muted-foreground">
                                                                DB: {backup.db_name}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-sm text-muted-foreground">
                                                    {formatDate(backup.created_at)}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap items-center gap-1">
                                                        {backup.has_database && (
                                                            <Badge variant="outline" className="gap-1 text-[10px]">
                                                                <Database className="size-3 text-blue-500" /> DB
                                                            </Badge>
                                                        )}
                                                        {backup.has_images && (
                                                            <Badge variant="outline" className="gap-1 text-[10px]">
                                                                <Image className="size-3 text-purple-500" /> Media
                                                            </Badge>
                                                        )}
                                                        {backup.include_recordings && (
                                                            <Badge variant="outline" className="text-[10px]">+Audio</Badge>
                                                        )}
                                                        {backup.format === 'legacy' && (
                                                            <Badge variant="secondary" className="text-[10px]">Legacy</Badge>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs font-semibold tabular-nums">
                                                    {backup.format === 'tar.gz'
                                                        ? formatFileSize(backup.archive_size)
                                                        : formatFileSize(backup.database_size + backup.images_size)}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center justify-end gap-1">
                                                        {backup.format === 'tar.gz' ? (
                                                            <>
                                                                <a
                                                                    href={`/backup/download/${encodeURIComponent(backup.folder)}/archive`}
                                                                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                                                                >
                                                                    <Download className="size-3" />
                                                                    TAR.GZ
                                                                </a>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setRestoreTarget(backup.folder)}
                                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30"
                                                                >
                                                                    <RotateCcw className="size-3" />
                                                                    Restore
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                {backup.has_database && (
                                                                    <a
                                                                        href={`/backup/download/${encodeURIComponent(backup.folder)}/database`}
                                                                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30"
                                                                    >
                                                                        <Download className="size-3" />
                                                                        SQL
                                                                    </a>
                                                                )}
                                                                {backup.has_images && (
                                                                    <a
                                                                        href={`/backup/download/${encodeURIComponent(backup.folder)}/images`}
                                                                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-purple-600 transition-colors hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-950/30"
                                                                    >
                                                                        <Download className="size-3" />
                                                                        ZIP
                                                                    </a>
                                                                )}
                                                            </>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget(backup.folder)}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                                                        >
                                                            <Trash2 className="size-3" />
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="border-dashed">
                            <CardContent className="flex flex-col items-center justify-center p-14 text-center">
                                <div className="rounded-2xl bg-muted p-4">
                                    <DatabaseBackup className="size-10 text-muted-foreground opacity-40" />
                                </div>
                                <p className="mt-4 text-sm font-medium text-muted-foreground">Belum ada arsip backup.</p>
                                <p className="text-xs text-muted-foreground">Klik tombol &quot;Buat Backup (.tar.gz)&quot; untuk memulai.</p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Restore Section */}
                <div className="space-y-3">
                    <Heading title="Restore dari File" description="Upload arsip .tar.gz atau file backup legacy (.sql / .zip)" />
                    <div className="grid gap-4 md:grid-cols-3">
                        {/* Restore Full TAR.GZ */}
                        <Card className="border-emerald-500/40 bg-emerald-500/[0.03] transition-colors hover:border-emerald-500/70">
                            <CardHeader className="flex flex-row items-center gap-3 pb-2">
                                <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-2.5 text-white shadow-sm">
                                    <Archive className="size-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-base font-semibold">Restore Full (.tar.gz)</CardTitle>
                                    <p className="text-xs text-muted-foreground">Database + media sekaligus</p>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="mb-4 text-sm text-muted-foreground">
                                    Upload file <strong>.tar.gz</strong>, <strong>.tgz</strong>, atau <strong>.tar</strong> hasil backup untuk mengembalikan data.
                                </p>
                                <Button
                                    className="w-full cursor-pointer gap-2 bg-emerald-600 hover:bg-emerald-700"
                                    onClick={() => setRestoreArchiveOpen(true)}
                                >
                                    <HardDriveUpload className="size-4" />
                                    Upload Arsip .tar.gz
                                </Button>
                            </CardContent>
                        </Card>

                        {/* Restore Database Legacy */}
                        <Card className="transition-colors hover:border-blue-500/50">
                            <CardHeader className="flex flex-row items-center gap-3 pb-2">
                                <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 text-white shadow-sm">
                                    <Database className="size-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-base font-semibold">Restore SQL</CardTitle>
                                    <p className="text-xs text-muted-foreground">Legacy file .sql</p>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="mb-4 text-sm text-muted-foreground">
                                    Mengembalikan database saja dari file <strong>.sql</strong> backup lama.
                                </p>
                                <Button
                                    variant="outline"
                                    className="w-full cursor-pointer gap-2"
                                    onClick={() => setRestoreDbOpen(true)}
                                >
                                    <HardDriveUpload className="size-4" />
                                    Upload File SQL
                                </Button>
                            </CardContent>
                        </Card>

                        {/* Restore Images Legacy */}
                        <Card className="transition-colors hover:border-purple-500/50">
                            <CardHeader className="flex flex-row items-center gap-3 pb-2">
                                <div className="rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 p-2.5 text-white shadow-sm">
                                    <Image className="size-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-base font-semibold">Restore Media</CardTitle>
                                    <p className="text-xs text-muted-foreground">Legacy .zip atau .tar.gz</p>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="mb-4 text-sm text-muted-foreground">
                                    Mengembalikan gambar/media dari file <strong>.zip</strong> atau <strong>.tar.gz</strong>.
                                </p>
                                <Button
                                    variant="outline"
                                    className="w-full cursor-pointer gap-2"
                                    onClick={() => setRestoreImgOpen(true)}
                                >
                                    <HardDriveUpload className="size-4" />
                                    Upload ZIP / TAR.GZ
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                            <Trash2 className="size-6 text-red-600" />
                        </div>
                        <DialogTitle className="text-center">Hapus Backup</DialogTitle>
                        <DialogDescription className="text-center">
                            Apakah Anda yakin ingin menghapus backup <strong className="break-all">{deleteTarget}</strong>? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button variant="outline" onClick={() => setDeleteTarget(null)}>Batal</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting} className="gap-2">
                            {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Restore Existing Backup Dialog */}
            <Dialog open={!!restoreTarget} onOpenChange={(open) => !open && setRestoreTarget(null)}>
                <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                            <AlertTriangle className="size-6 text-amber-600" />
                        </div>
                        <DialogTitle className="text-center">Restore dari Arsip Server</DialogTitle>
                        <DialogDescription className="text-center">
                            Data database &amp; media saat ini akan ditimpa dengan isi dari{' '}
                            <strong className="break-all font-mono text-xs">{restoreTarget}</strong>.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button variant="outline" onClick={() => setRestoreTarget(null)}>Batal</Button>
                        <Button onClick={handleRestoreExisting} disabled={restoringExisting} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                            {restoringExisting ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                            Restore Sekarang
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Restore Upload TAR.GZ Dialog */}
            <Dialog open={restoreArchiveOpen} onOpenChange={setRestoreArchiveOpen}>
                <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                            <Archive className="size-6 text-emerald-600" />
                        </div>
                        <DialogTitle className="text-center">Restore Full Backup (.tar.gz)</DialogTitle>
                        <DialogDescription className="text-center">
                            <span className="font-semibold text-red-600">Peringatan:</span> Database &amp; media yang ada akan ditimpa oleh isi arsip.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center dark:border-emerald-800 dark:bg-emerald-950/20">
                            <input
                                ref={archiveFileRef}
                                type="file"
                                accept=".tar.gz,.tgz,.tar,application/gzip,application/x-tar"
                                className="hidden"
                                onChange={(e) => setArchiveFile(e.target.files?.[0] || null)}
                            />
                            {archiveFile ? (
                                <div className="flex items-center justify-center gap-2 text-sm">
                                    <Archive className="size-5 shrink-0 text-emerald-600" />
                                    <span className="truncate font-medium">{archiveFile.name}</span>
                                    <span className="shrink-0 text-xs text-muted-foreground">({formatFileSize(archiveFile.size)})</span>
                                </div>
                            ) : (
                                <button type="button" onClick={() => archiveFileRef.current?.click()} className="cursor-pointer space-y-2">
                                    <Upload className="mx-auto size-8 text-emerald-500" />
                                    <p className="text-sm text-muted-foreground">
                                        Klik untuk memilih file <strong>.tar.gz / .tgz / .tar</strong>
                                    </p>
                                </button>
                            )}
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setRestoreArchiveOpen(false);
                                setArchiveFile(null);
                                if (archiveFileRef.current) archiveFileRef.current.value = '';
                            }}
                        >
                            Batal
                        </Button>
                        <Button
                            onClick={handleRestoreArchive}
                            disabled={!archiveFile || restoringArchive}
                            className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                        >
                            {restoringArchive ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                            Restore Arsip
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Restore Database Dialog */}
            <Dialog open={restoreDbOpen} onOpenChange={setRestoreDbOpen}>
                <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                            <AlertTriangle className="size-6 text-amber-600" />
                        </div>
                        <DialogTitle className="text-center">Restore Database (.sql)</DialogTitle>
                        <DialogDescription className="text-center">
                            <span className="font-semibold text-red-600">Peringatan:</span> Seluruh database saat ini akan ditimpa.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-6 text-center dark:border-blue-800 dark:bg-blue-950/20">
                            <input
                                ref={dbFileRef}
                                type="file"
                                accept=".sql"
                                className="hidden"
                                onChange={(e) => setDbFile(e.target.files?.[0] || null)}
                            />
                            {dbFile ? (
                                <div className="flex items-center justify-center gap-2 text-sm">
                                    <Database className="size-5 shrink-0 text-blue-500" />
                                    <span className="truncate font-medium">{dbFile.name}</span>
                                    <span className="shrink-0 text-xs text-muted-foreground">({formatFileSize(dbFile.size)})</span>
                                </div>
                            ) : (
                                <button type="button" onClick={() => dbFileRef.current?.click()} className="cursor-pointer space-y-2">
                                    <Upload className="mx-auto size-8 text-blue-400" />
                                    <p className="text-sm text-muted-foreground">
                                        Klik untuk memilih file <strong>.sql</strong>
                                    </p>
                                </button>
                            )}
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setRestoreDbOpen(false);
                                setDbFile(null);
                                if (dbFileRef.current) dbFileRef.current.value = '';
                            }}
                        >
                            Batal
                        </Button>
                        <Button onClick={handleRestoreDb} disabled={!dbFile || restoringDb} className="gap-2 bg-blue-600 hover:bg-blue-700">
                            {restoringDb ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                            Restore Database
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Restore Images Dialog */}
            <Dialog open={restoreImgOpen} onOpenChange={setRestoreImgOpen}>
                <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                            <ShieldAlert className="size-6 text-amber-600" />
                        </div>
                        <DialogTitle className="text-center">Restore Media (.zip / .tar.gz)</DialogTitle>
                        <DialogDescription className="text-center">
                            <span className="font-semibold text-red-600">Peringatan:</span> File media yang ada dapat ditimpa oleh isi backup.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/50 p-6 text-center dark:border-purple-800 dark:bg-purple-950/20">
                            <input
                                ref={imgFileRef}
                                type="file"
                                accept=".zip,.tar.gz,.tgz,.tar"
                                className="hidden"
                                onChange={(e) => setImgFile(e.target.files?.[0] || null)}
                            />
                            {imgFile ? (
                                <div className="flex items-center justify-center gap-2 text-sm">
                                    <Image className="size-5 shrink-0 text-purple-500" />
                                    <span className="truncate font-medium">{imgFile.name}</span>
                                    <span className="shrink-0 text-xs text-muted-foreground">({formatFileSize(imgFile.size)})</span>
                                </div>
                            ) : (
                                <button type="button" onClick={() => imgFileRef.current?.click()} className="cursor-pointer space-y-2">
                                    <Upload className="mx-auto size-8 text-purple-400" />
                                    <p className="text-sm text-muted-foreground">
                                        Klik untuk memilih file <strong>.zip / .tar.gz</strong>
                                    </p>
                                </button>
                            )}
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setRestoreImgOpen(false);
                                setImgFile(null);
                                if (imgFileRef.current) imgFileRef.current.value = '';
                            }}
                        >
                            Batal
                        </Button>
                        <Button onClick={handleRestoreImg} disabled={!imgFile || restoringImg} className="gap-2 bg-purple-600 hover:bg-purple-700">
                            {restoringImg ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                            Restore Media
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
