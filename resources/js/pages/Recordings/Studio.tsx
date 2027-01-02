import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import AppLayout from '@/layouts/app-layout';
import { extractSpeaker, parseRecordingTitle } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpRight,
    Download,
    FileAudio,
    LoaderCircle,
    Pause,
    Play,
    RotateCcw,
    RotateCw,
    Save,
    Scissors,
    Square,
    Trash2,
    Upload,
    UserRound,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

interface RecordingItem {
    id: number;
    title: string;
    speaker?: string | null;
    kitab?: string | null;
    location?: string | null;
    type?: string | null;
    notes?: string | null;
    channel_id: number | null;
    channel: { id: number; name: string } | null;
    file_path: string;
    file_size: number;
    duration?: number | null;
    status: string;
    is_published: boolean;
    recorded_at?: string | null;
    created_at: string | null;
    updated_at: string | null;
}

interface ChannelOption {
    id: number;
    name: string;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

function formatTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00:00';
    const total = Math.floor(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function parseTime(str: string): number {
    if (!str) return 0;
    const parts = str.split(':').map((p) => Number(p) || 0);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
}

function formatBytes(bytes: number): string {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
}

function toDatetimeLocal(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function Studio({
    recording,
    channels = [],
}: {
    recording: RecordingItem;
    channels: ChannelOption[];
}) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Audio Rekaman', href: '/recordings' },
        { title: 'Studio Editor', href: `/recordings/${recording.id}/edit` },
    ];

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [playbackRate, setPlaybackRate] = useState<number>(1);
    const [draggingFile, setDraggingFile] = useState(false);
    const [newAudioPreviewUrl, setNewAudioPreviewUrl] = useState<string | null>(null);
    const [showTrimConfirm, setShowTrimConfirm] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showStopConfirm, setShowStopConfirm] = useState(false);

    const form = useForm<{
        _method: 'PATCH';
        title: string;
        speaker: string;
        kitab: string;
        location: string;
        type: string;
        notes: string;
        channel_id: string;
        is_published: boolean;
        recorded_at: string;
        audio: File | null;
    }>({
        _method: 'PATCH',
        title: recording.title || '',
        speaker: recording.speaker || '',
        kitab: recording.kitab || '',
        location: recording.location || '',
        type: recording.type || 'rutin',
        notes: recording.notes || '',
        channel_id: recording.channel_id ? String(recording.channel_id) : '',
        is_published: !!recording.is_published,
        recorded_at: toDatetimeLocal(recording.recorded_at || recording.created_at),
        audio: null,
    });

    const trimForm = useForm<{ start_time: string; end_time: string }>({
        start_time: '00:00:00',
        end_time: '00:00:00',
    });

    const audioSrc = useMemo(() => {
        const version = recording.updated_at ? new Date(recording.updated_at).getTime() : Date.now();
        return `/storage/${recording.file_path}?v=${version}`;
    }, [recording.file_path, recording.updated_at]);

    const parsedPreview = useMemo(() => parseRecordingTitle(form.data.title), [form.data.title]);
    const detectedSpeaker = useMemo(
        () => parsedPreview.speaker || extractSpeaker(form.data.title),
        [parsedPreview.speaker, form.data.title],
    );

    useEffect(() => {
        if (!form.data.audio) {
            setNewAudioPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(form.data.audio);
        setNewAudioPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.audio]);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/recordings/${recording.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.setData('audio', null);
                if (fileInputRef.current) fileInputRef.current.value = '';
                toast.success('Perubahan rekaman berhasil disimpan.');
            },
        });
    };

    const togglePlay = () => {
        const el = audioRef.current;
        if (!el) return;
        if (el.paused) {
            el.play().catch(() => toast.error('Audio gagal diputar.'));
        } else {
            el.pause();
        }
    };

    const seekBy = (delta: number) => {
        const el = audioRef.current;
        if (!el) return;
        const next = Math.max(0, Math.min(duration || 0, el.currentTime + delta));
        el.currentTime = next;
        setCurrentTime(next);
    };

    const seekTo = (time: number) => {
        const el = audioRef.current;
        if (!el) return;
        el.currentTime = time;
        setCurrentTime(time);
    };

    const cycleSpeed = () => {
        const idx = SPEEDS.indexOf(playbackRate as (typeof SPEEDS)[number]);
        const next = SPEEDS[(idx + 1) % SPEEDS.length];
        setPlaybackRate(next);
        if (audioRef.current) audioRef.current.playbackRate = next;
    };

    const startSec = parseTime(trimForm.data.start_time);
    const endSec = parseTime(trimForm.data.end_time);
    const keepDuration = Math.max(0, endSec - startSec);
    const safeDur = duration > 0 ? duration : 1;
    const startPct = Math.min(100, Math.max(0, (startSec / safeDur) * 100));
    const endPct = Math.min(100, Math.max(startPct, (endSec / safeDur) * 100));
    const playheadPct = Math.min(100, Math.max(0, (currentTime / safeDur) * 100));

    const handleSetStartNow = () => {
        const maxVal = Math.max(0, endSec - 1);
        const val = Math.min(Math.floor(currentTime), maxVal);
        trimForm.setData('start_time', formatTime(val));
    };

    const handleSetEndNow = () => {
        const minVal = startSec + 1;
        const maxVal = duration > 0 ? Math.floor(duration) : minVal;
        const val = Math.min(maxVal, Math.max(minVal, Math.floor(currentTime)));
        trimForm.setData('end_time', formatTime(val));
    };

    const handlePreviewTrim = () => {
        const el = audioRef.current;
        if (!el) return;
        el.currentTime = startSec;
        setCurrentTime(startSec);
        el.play().catch(() => undefined);
    };

    const executeTrim = () => {
        trimForm.post(`/recordings/${recording.id}/trim`, {
            preserveScroll: true,
            onSuccess: () => {
                setShowTrimConfirm(false);
                toast.success('Audio berhasil dipotong.');
            },
            onError: () => setShowTrimConfirm(false),
        });
    };

    const executeDelete = () => {
        router.delete(`/recordings/${recording.id}`, {
            onSuccess: () => router.visit('/recordings'),
        });
    };

    const executeStop = () => {
        router.post(
            `/recordings/${recording.id}/stop`,
            {},
            { onSuccess: () => setShowStopConfirm(false) },
        );
    };

    const handleFilePicked = (file?: File | null) => {
        if (!file) return;
        if (!file.type.startsWith('audio/')) {
            toast.error('Harap pilih file audio (MP3, WAV, AAC, OGG, M4A).');
            return;
        }
        form.setData('audio', file);
    };

    const isCompleted = recording.status === 'completed';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Studio Editor — ${recording.title}`} />

            <div className="w-full max-w-full min-w-0 overflow-x-clip px-4 py-5 sm:px-6 sm:py-6">
                {/* Sticky Studio Top Bar */}
                <div className="mb-5 flex w-full min-w-0 flex-col justify-between gap-3 border-b pb-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                        <Button variant="outline" size="icon" className="mt-0.5 size-9 shrink-0" asChild>
                            <Link href="/recordings" aria-label="Kembali ke daftar rekaman">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                                    Audio Studio
                                </h1>
                                <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                        isCompleted
                                            ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                            : 'border-red-500/30 bg-red-500/12 text-red-700 dark:text-red-300'
                                    }`}
                                >
                                    {isCompleted ? 'Siap' : 'Merekam'}
                                </span>
                                <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                        form.data.is_published
                                            ? 'border-primary/30 bg-primary/10 text-primary'
                                            : 'border-border bg-muted text-muted-foreground'
                                    }`}
                                >
                                    {form.data.is_published ? 'Published' : 'Draft'}
                                </span>
                            </div>
                            <p className="text-muted-foreground line-clamp-2 break-words text-xs sm:text-sm">
                                {recording.title}
                            </p>
                        </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:justify-end">
                        {isCompleted && (
                            <Button variant="outline" size="sm" asChild>
                                <a href={audioSrc} download={`${recording.title}.mp3`}>
                                    <Download className="mr-1.5 size-4" /> Unduh
                                </a>
                            </Button>
                        )}
                        <Button variant="outline" size="sm" asChild>
                            <a href="/audio" target="_blank" rel="noopener noreferrer">
                                Publik <ArrowUpRight className="ml-1 size-3.5" />
                            </a>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setShowDeleteConfirm(true)}
                        >
                            <Trash2 className="mr-1.5 size-4" /> Hapus
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={form.processing}
                            onClick={handleSave}
                        >
                            {form.processing ? (
                                <LoaderCircle className="mr-1.5 size-4 animate-spin" />
                            ) : (
                                <Save className="mr-1.5 size-4" />
                            )}
                            Simpan Perubahan
                        </Button>
                    </div>
                </div>

                <div className="grid w-full min-w-0 gap-6 xl:grid-cols-12">
                    {/* Left Studio Deck (8 cols) */}
                    <div className="min-w-0 space-y-6 xl:col-span-8">
                        {/* Live Public Card Preview */}
                        <Card className="bg-muted/25 min-w-0 overflow-hidden border-dashed">
                            <CardContent className="min-w-0 p-4">
                                <p className="text-muted-foreground mb-2 text-[10px] font-semibold tracking-wider uppercase">
                                    Preview Tampilan di Halaman Publik (/audio)
                                </p>
                                <div className="flex items-center gap-3">
                                    <div className="bg-primary text-primary-foreground flex size-10 shrink-0 items-center justify-center rounded-full">
                                        <Play className="ml-0.5 size-4 fill-current" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="line-clamp-2 break-words text-sm font-bold sm:text-base">
                                            {parsedPreview.headline || 'Judul rekaman...'}
                                        </p>
                                        {detectedSpeaker ? (
                                            <p className="text-primary mt-0.5 inline-flex items-center gap-1 text-xs font-medium">
                                                <UserRound className="size-3.5" />
                                                {detectedSpeaker}
                                            </p>
                                        ) : (
                                            <p className="text-muted-foreground mt-0.5 text-xs">
                                                Pemateri belum terdeteksi — sertakan kata &ldquo;Ustadz ...&rdquo; atau pemisah &ldquo;||&rdquo;
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Audio Player & Integrated Trim Deck */}
                        <Card className="min-w-0 overflow-hidden">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <FileAudio className="text-primary size-4" />
                                    Pemutar &amp; Pemotong Audio
                                </CardTitle>
                                <CardDescription>
                                    Putar rekaman, tandai titik mulai/selesai, dan potong langsung dalam satu ruang kerja.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-5">
                                {isCompleted ? (
                                    <>
                                        <audio
                                            ref={audioRef}
                                            src={audioSrc}
                                            preload="metadata"
                                            onPlay={() => setPlaying(true)}
                                            onPause={() => setPlaying(false)}
                                            onEnded={() => setPlaying(false)}
                                            onTimeUpdate={(e) => {
                                                const t = (e.target as HTMLAudioElement).currentTime;
                                                setCurrentTime(t);
                                            }}
                                            onLoadedMetadata={(e) => {
                                                const el = e.target as HTMLAudioElement;
                                                const d = Number.isFinite(el.duration) ? el.duration : 0;
                                                setDuration(d);
                                                el.playbackRate = playbackRate;
                                                trimForm.setData({
                                                    start_time: '00:00:00',
                                                    end_time: formatTime(d),
                                                });
                                            }}
                                        />

                                        {/* Transport Controls */}
                                        <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-9 rounded-full"
                                                    onClick={() => seekBy(-10)}
                                                    title="Mundur 10 detik"
                                                >
                                                    <RotateCcw className="size-4" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    className="size-12 rounded-full shadow-sm"
                                                    onClick={togglePlay}
                                                    aria-label={playing ? 'Jeda' : 'Putar'}
                                                >
                                                    {playing ? (
                                                        <Pause className="size-5 fill-current" />
                                                    ) : (
                                                        <Play className="ml-0.5 size-5 fill-current" />
                                                    )}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-9 rounded-full"
                                                    onClick={() => seekBy(10)}
                                                    title="Maju 10 detik"
                                                >
                                                    <RotateCw className="size-4" />
                                                </Button>
                                            </div>

                                            <div className="font-mono text-sm font-semibold tabular-nums">
                                                <span>{formatTime(currentTime)}</span>
                                                <span className="text-muted-foreground mx-1.5">/</span>
                                                <span className="text-muted-foreground">
                                                    {formatTime(duration)}
                                                </span>
                                            </div>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="w-16 font-mono text-xs font-bold"
                                                onClick={cycleSpeed}
                                            >
                                                {playbackRate}x
                                            </Button>
                                        </div>

                                        {/* Visual Timeline with Shaded Keep Range */}
                                        <div className="space-y-3">
                                            <div className="relative flex h-12 items-center select-none">
                                                {/* Base Track */}
                                                <div className="bg-muted absolute inset-x-0 h-5 rounded-md border" />

                                                {/* Keep Region */}
                                                <div
                                                    className="bg-primary/20 border-primary/50 pointer-events-none absolute h-5 border-x-2"
                                                    style={{
                                                        left: `${startPct}%`,
                                                        width: `${Math.max(0, endPct - startPct)}%`,
                                                    }}
                                                />

                                                {/* Playhead */}
                                                <div
                                                    className="bg-foreground pointer-events-none absolute top-1 bottom-1 z-20 w-0.5"
                                                    style={{ left: `${playheadPct}%` }}
                                                />

                                                {/* Click-to-seek overlay */}
                                                <input
                                                    type="range"
                                                    aria-label="Posisi pemutaran"
                                                    min={0}
                                                    max={duration || 1}
                                                    step="0.5"
                                                    value={currentTime}
                                                    onChange={(e) => seekTo(Number(e.target.value))}
                                                    className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                                                />
                                            </div>

                                            {/* Dual Range Sliders */}
                                            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                                                <div className="bg-background min-w-0 space-y-2 rounded-lg border p-3">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Label className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                                            Mulai Potongan
                                                        </Label>
                                                        <button
                                                            type="button"
                                                            onClick={handleSetStartNow}
                                                            className="text-primary cursor-pointer text-[11px] font-medium hover:underline"
                                                        >
                                                            Ambil posisi saat ini
                                                        </button>
                                                    </div>
                                                    <Input
                                                        value={trimForm.data.start_time}
                                                        onChange={(e) => trimForm.setData('start_time', e.target.value)}
                                                        placeholder="00:00:00"
                                                        className="h-9 font-mono text-sm"
                                                    />
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={duration || 100}
                                                        step={1}
                                                        value={startSec}
                                                        onChange={(e) => {
                                                            const val = Math.min(Number(e.target.value), Math.max(0, endSec - 1));
                                                            trimForm.setData('start_time', formatTime(val));
                                                            seekTo(val);
                                                        }}
                                                        className="accent-primary w-full cursor-pointer"
                                                    />
                                                </div>

                                                <div className="bg-background min-w-0 space-y-2 rounded-lg border p-3">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Label className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                                                            Selesai Potongan
                                                        </Label>
                                                        <button
                                                            type="button"
                                                            onClick={handleSetEndNow}
                                                            className="text-primary cursor-pointer text-[11px] font-medium hover:underline"
                                                        >
                                                            Ambil posisi saat ini
                                                        </button>
                                                    </div>
                                                    <Input
                                                        value={trimForm.data.end_time}
                                                        onChange={(e) => trimForm.setData('end_time', e.target.value)}
                                                        placeholder="00:00:00"
                                                        className="h-9 font-mono text-sm"
                                                    />
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={duration || 100}
                                                        step={1}
                                                        value={endSec}
                                                        onChange={(e) => {
                                                            const val = Math.max(Number(e.target.value), startSec + 1);
                                                            trimForm.setData('end_time', formatTime(val));
                                                            seekTo(val);
                                                        }}
                                                        className="w-full cursor-pointer accent-amber-500"
                                                    />
                                                </div>
                                            </div>

                                            <div className="bg-muted/35 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs">
                                                <span>
                                                    Durasi hasil potongan:{' '}
                                                    <strong className="font-mono">{formatTime(keepDuration)}</strong>
                                                    {duration > 0 && (
                                                        <span className="text-muted-foreground">
                                                            {' '}
                                                            dari {formatTime(duration)}
                                                        </span>
                                                    )}
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 text-xs"
                                                        onClick={handlePreviewTrim}
                                                    >
                                                        <Play className="mr-1 size-3.5" /> Preview Awal
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="sm"
                                                        className="h-8 text-xs"
                                                        disabled={trimForm.processing || keepDuration <= 0}
                                                        onClick={() => setShowTrimConfirm(true)}
                                                    >
                                                        <Scissors className="mr-1 size-3.5" /> Potong &amp; Timpa
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="border-destructive/30 bg-destructive/5 flex flex-col items-center justify-between gap-4 rounded-xl border p-6 text-center sm:flex-row sm:text-left">
                                        <div>
                                            <p className="font-semibold">Siaran Sedang Direkam</p>
                                            <p className="text-muted-foreground text-sm">
                                                Pemutar dan pemotong audio aktif setelah rekaman dihentikan atau selesai.
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="sm"
                                            onClick={() => setShowStopConfirm(true)}
                                        >
                                            <Square className="mr-1.5 size-3.5 fill-current" /> Hentikan Rekaman
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Replace Audio File Card */}
                        <Card className="min-w-0 overflow-hidden">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Upload className="text-primary size-4" />
                                    Ganti File Audio
                                </CardTitle>
                                <CardDescription>
                                    Opsional — unggah file baru (MP3, WAV, AAC, OGG, M4A, maks 500 MB) untuk mengganti rekaman saat ini.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <input
                                    ref={fileInputRef}
                                    id="replace_audio_input"
                                    type="file"
                                    accept="audio/*"
                                    className="sr-only"
                                    onChange={(e) => handleFilePicked(e.target.files?.[0])}
                                />

                                {!form.data.audio ? (
                                    <label
                                        htmlFor="replace_audio_input"
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setDraggingFile(true);
                                        }}
                                        onDragLeave={() => setDraggingFile(false)}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            setDraggingFile(false);
                                            handleFilePicked(e.dataTransfer.files?.[0]);
                                        }}
                                        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
                                            draggingFile
                                                ? 'border-primary bg-primary/5'
                                                : 'border-border bg-muted/30 hover:border-primary/60 hover:bg-muted/60'
                                        }`}
                                    >
                                        <Upload className="text-muted-foreground mb-2 size-6" />
                                        <p className="text-sm font-medium">
                                            Klik atau seret file audio ke sini
                                        </p>
                                        <p className="text-muted-foreground mt-1 text-xs">
                                            File lama ({formatBytes(recording.file_size)}) akan diganti saat Anda klik Simpan Perubahan.
                                        </p>
                                    </label>
                                ) : (
                                    <div className="bg-muted/35 space-y-3 rounded-xl border p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">
                                                    {form.data.audio.name}
                                                </p>
                                                <p className="text-muted-foreground text-xs">
                                                    Ukuran baru: {formatBytes(form.data.audio.size)} (sebelumnya{' '}
                                                    {formatBytes(recording.file_size)})
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 shrink-0"
                                                onClick={() => {
                                                    form.setData('audio', null);
                                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                                }}
                                            >
                                                <X className="size-4" />
                                            </Button>
                                        </div>

                                        {newAudioPreviewUrl && (
                                            <audio controls className="h-9 w-full" src={newAudioPreviewUrl} />
                                        )}

                                        {form.progress && (
                                            <div className="space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span>Mengunggah...</span>
                                                    <span className="font-mono">{form.progress.percentage}%</span>
                                                </div>
                                                <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                                    <div
                                                        className="bg-primary h-full transition-all"
                                                        style={{ width: `${form.progress.percentage}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <InputError className="mt-2" message={form.errors.audio} />
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Attributes Sidebar (4 cols) */}
                    <form onSubmit={handleSave} className="min-w-0 space-y-5 xl:col-span-4">
                        <div className="min-w-0 space-y-5 xl:sticky xl:top-6">
                            <Card className="min-w-0 overflow-hidden">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">Atribut Rekaman</CardTitle>
                                    <CardDescription>
                                        Ubah judul, channel, tanggal arsip, dan status publikasi.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="bg-muted/40 flex items-center justify-between rounded-lg border px-3 py-2.5">
                                        <div>
                                            <Label htmlFor="studio_publish" className="text-sm font-semibold">
                                                Publish ke Publik
                                            </Label>
                                            <p className="text-muted-foreground text-[11px]">
                                                Tampil di halaman /audio &amp; pencarian
                                            </p>
                                        </div>
                                        <Switch
                                            id="studio_publish"
                                            checked={form.data.is_published}
                                            onCheckedChange={(checked) => form.setData('is_published', checked)}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="studio_title">Judul Rekaman</Label>
                                        <textarea
                                            id="studio_title"
                                            rows={3}
                                            value={form.data.title}
                                            onChange={(e) => form.setData('title', e.target.value)}
                                            placeholder="Contoh: Kitab Tauhid || Al-Ustadz Fulan hafidzahullah || Masjid Al-Abror"
                                            className="border-input bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex w-full rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                                        />
                                        <p className="text-muted-foreground text-[11px]">
                                            Gunakan pemisah <code className="bg-muted rounded px-1">||</code> agar judul &amp; pemateri otomatis rapi.
                                        </p>
                                        <InputError message={form.errors.title} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="studio_channel">Channel Radio</Label>
                                        <select
                                            id="studio_channel"
                                            value={form.data.channel_id}
                                            onChange={(e) => form.setData('channel_id', e.target.value)}
                                            className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1.5 text-sm shadow-xs outline-none"
                                        >
                                            <option value="">— Tanpa Channel —</option>
                                            {channels.map((ch) => (
                                                <option key={ch.id} value={ch.id}>
                                                    {ch.name}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={form.errors.channel_id} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="studio_date">Tanggal Rekaman</Label>
                                        <Input
                                            id="studio_date"
                                            type="datetime-local"
                                            value={form.data.recorded_at}
                                            onChange={(e) => form.setData('recorded_at', e.target.value)}
                                            className="h-9"
                                        />
                                        <p className="text-muted-foreground text-[11px]">
                                            Menentukan pengelompokan tahun di halaman /audio.
                                        </p>
                                        <InputError message={form.errors.recorded_at} />
                                    </div>

                                    <div className="space-y-3 border-t pt-3">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            Metadata Pencarian
                                        </p>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="studio_speaker">Pemateri / Ustadz</Label>
                                            <Input
                                                id="studio_speaker"
                                                value={form.data.speaker}
                                                onChange={(e) => form.setData('speaker', e.target.value)}
                                                placeholder="Ustadz Abu ..."
                                                className="h-9"
                                            />
                                            <InputError message={form.errors.speaker} />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="studio_kitab">Kitab / Seri</Label>
                                            <Input
                                                id="studio_kitab"
                                                value={form.data.kitab}
                                                onChange={(e) => form.setData('kitab', e.target.value)}
                                                placeholder="Contoh: Kitab Tauhid"
                                                className="h-9"
                                            />
                                            <InputError message={form.errors.kitab} />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="studio_location">Lokasi / Masjid</Label>
                                            <Input
                                                id="studio_location"
                                                value={form.data.location}
                                                onChange={(e) => form.setData('location', e.target.value)}
                                                placeholder="Contoh: Masjid Al-Abror"
                                                className="h-9"
                                            />
                                            <InputError message={form.errors.location} />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="studio_type">Jenis Kajian</Label>
                                            <select
                                                id="studio_type"
                                                value={form.data.type}
                                                onChange={(e) => form.setData('type', e.target.value)}
                                                className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1.5 text-sm shadow-xs outline-none"
                                            >
                                                <option value="rutin">Rutin</option>
                                                <option value="dauroh">Dauroh</option>
                                                <option value="khutbah">Khutbah</option>
                                                <option value="tahsin">Tahsin / Bahasa Arab</option>
                                                <option value="spesial">Spesial / Tematik</option>
                                            </select>
                                            <InputError message={form.errors.type} />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="studio_notes">Catatan / Ringkasan (Opsional)</Label>
                                            <textarea
                                                id="studio_notes"
                                                rows={2}
                                                value={form.data.notes}
                                                onChange={(e) => form.setData('notes', e.target.value)}
                                                placeholder="Catatan singkat pembahasan kajian..."
                                                className="border-input bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex w-full rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                                            />
                                            <InputError message={form.errors.notes} />
                                        </div>
                                    </div>

                                    <Button type="submit" className="w-full" disabled={form.processing}>
                                        {form.processing ? (
                                            <LoaderCircle className="mr-1.5 size-4 animate-spin" />
                                        ) : (
                                            <Save className="mr-1.5 size-4" />
                                        )}
                                        Simpan Perubahan
                                    </Button>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm">Info Teknis File</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-xs">
                                    <div className="flex justify-between gap-2">
                                        <span className="text-muted-foreground">ID Rekaman</span>
                                        <span className="font-mono font-semibold">#{recording.id}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-muted-foreground">Ukuran File</span>
                                        <span className="font-mono font-semibold">
                                            {formatBytes(recording.file_size)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-muted-foreground">Durasi</span>
                                        <span className="font-mono font-semibold">
                                            {duration > 0 ? formatTime(duration) : '—'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-muted-foreground">Diperbarui</span>
                                        <span className="font-medium">
                                            {recording.updated_at
                                                ? new Date(recording.updated_at).toLocaleString('id-ID', {
                                                      timeZone: 'Asia/Makassar',
                                                      dateStyle: 'medium',
                                                      timeStyle: 'short',
                                                  })
                                                : '—'}
                                        </span>
                                    </div>
                                    <div className="border-t pt-2">
                                        <span className="text-muted-foreground block">Path</span>
                                        <code className="text-muted-foreground mt-0.5 block break-all text-[10px]">
                                            {recording.file_path}
                                        </code>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </form>
                </div>
            </div>

            {/* Confirm Trim */}
            <Dialog open={showTrimConfirm} onOpenChange={setShowTrimConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Konfirmasi Potong Audio</DialogTitle>
                        <DialogDescription>
                            Audio akan dipotong dari <strong>{trimForm.data.start_time}</strong> hingga{' '}
                            <strong>{trimForm.data.end_time}</strong> (durasi{' '}
                            <strong>{formatTime(keepDuration)}</strong>). File asli akan langsung tertimpa untuk menghemat ruang penyimpanan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setShowTrimConfirm(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={executeTrim} disabled={trimForm.processing}>
                            {trimForm.processing ? 'Memotong...' : 'Ya, Potong & Timpa'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Confirm Delete */}
            <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Rekaman?</DialogTitle>
                        <DialogDescription>
                            Rekaman &ldquo;{recording.title}&rdquo; beserta file audio di server akan dihapus permanen.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={executeDelete}>
                            Ya, Hapus Permanen
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Confirm Stop */}
            <Dialog open={showStopConfirm} onOpenChange={setShowStopConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hentikan Rekaman?</DialogTitle>
                        <DialogDescription>
                            Proses rekaman FFmpeg yang sedang berjalan akan dihentikan dan file audio disimpan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setShowStopConfirm(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={executeStop}>
                            Ya, Hentikan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
