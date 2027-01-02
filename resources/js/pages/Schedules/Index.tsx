import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { formatScheduleWaText } from '@/lib/calendarReminder';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { BookOpen, CalendarDays, Check, Clock, Copy, ImagePlus, Loader2, MapPin, Pencil, Plus, Sparkles, Trash2, UserRound, X } from 'lucide-react';
import { FormEventHandler, useRef, useState } from 'react';
import { toast } from 'sonner';

interface ScheduleItem {
    id: number;
    title: string;
    speaker: string | null;
    kitab: string | null;
    type: 'rutin' | 'spesial' | 'dauroh';
    day_of_week: string | null;
    schedule_date: string | null;
    start_time: string | null;
    end_time: string | null;
    location: string | null;
    maps_url: string | null;
    image?: string | null;
    image_url?: string | null;
    notes: string | null;
    is_active: boolean;
    sort_order: number;
}

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Jadwal Kajian', href: '/schedules' },
];

const getXsrfToken = () => {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
};

export default function SchedulesIndex({
    schedules,
    aiReady = false,
}: {
    schedules: ScheduleItem[];
    aiReady?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<ScheduleItem | null>(null);
    const [filterType, setFilterType] = useState<'all' | 'rutin' | 'spesial' | 'dauroh'>('all');
    const [saving, setSaving] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [imageError, setImageError] = useState<string | undefined>(undefined);
    const imageInputRef = useRef<HTMLInputElement>(null);

    // AI parse & summary states
    const [rawAiText, setRawAiText] = useState('');
    const [parsingAi, setParsingAi] = useState(false);
    const [summaryOpen, setSummaryOpen] = useState(false);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [summaryText, setSummaryText] = useState('');
    const [copiedSummary, setCopiedSummary] = useState(false);
    const [copiedScheduleId, setCopiedScheduleId] = useState<number | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        title: '',
        speaker: '',
        kitab: '',
        type: 'rutin' as 'rutin' | 'spesial' | 'dauroh',
        day_of_week: 'Ahad',
        schedule_date: '',
        start_time: '18:30',
        end_time: '20:00',
        location: '',
        maps_url: '',
        notes: '',
        is_active: true,
        sort_order: 0,
    });

    const openCreate = () => {
        clearErrors();
        setEditing(null);
        reset();
        setImageFile(null);
        setImagePreview(null);
        setRemoveImage(false);
        setImageError(undefined);
        if (imageInputRef.current) imageInputRef.current.value = '';
        setOpen(true);
    };

    const openEdit = (item: ScheduleItem) => {
        clearErrors();
        setEditing(item);
        setImageFile(null);
        setRemoveImage(false);
        setImageError(undefined);
        setImagePreview(item.image_url || (item.image ? `/storage/${item.image}` : null));
        if (imageInputRef.current) imageInputRef.current.value = '';
        setData({
            title: item.title,
            speaker: item.speaker ?? '',
            kitab: item.kitab ?? '',
            type: item.type,
            day_of_week: item.day_of_week ?? 'Ahad',
            schedule_date: item.schedule_date ?? '',
            start_time: item.start_time ?? '',
            end_time: item.end_time ?? '',
            location: item.location ?? '',
            maps_url: item.maps_url ?? '',
            notes: item.notes ?? '',
            is_active: item.is_active,
            sort_order: item.sort_order ?? 0,
        });
        setOpen(true);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        setSaving(true);
        setImageError(undefined);
        const fd = new FormData();
        fd.append('title', data.title);
        fd.append('speaker', data.speaker);
        fd.append('kitab', data.kitab);
        fd.append('type', data.type);
        fd.append('day_of_week', data.day_of_week);
        fd.append('schedule_date', data.schedule_date);
        fd.append('start_time', data.start_time);
        fd.append('end_time', data.end_time);
        fd.append('location', data.location);
        fd.append('maps_url', data.maps_url);
        fd.append('notes', data.notes);
        fd.append('is_active', data.is_active ? '1' : '0');
        fd.append('sort_order', String(data.sort_order ?? 0));
        if (imageFile) {
            fd.append('image', imageFile);
        }
        if (removeImage) {
            fd.append('remove_image', '1');
        }

        const onError = (errs: Record<string, string>) => {
            if (errs.image) setImageError(errs.image);
            toast.error('Gagal menyimpan jadwal. Periksa kembali input.');
        };

        if (editing) {
            fd.append('_method', 'PUT');
            router.post(`/schedules/${editing.id}`, fd, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setOpen(false);
                    toast.success('Jadwal kajian diperbarui');
                },
                onError,
                onFinish: () => setSaving(false),
            });
        } else {
            router.post('/schedules', fd, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setOpen(false);
                    reset();
                    setImageFile(null);
                    setImagePreview(null);
                    toast.success('Jadwal kajian ditambahkan');
                },
                onError,
                onFinish: () => setSaving(false),
            });
        }
    };

    const handleToggle = (item: ScheduleItem) => {
        router.post(`/schedules/${item.id}/toggle`, {}, { preserveScroll: true });
    };

    const handleDelete = (item: ScheduleItem) => {
        if (!confirm(`Hapus jadwal "${item.title}"?`)) return;
        router.delete(`/schedules/${item.id}`, {
            preserveScroll: true,
            onSuccess: () => toast.success('Jadwal dihapus'),
        });
    };

    const handleParseWithAi = async () => {
        if (!rawAiText.trim()) return;
        setParsingAi(true);
        try {
            const res = await fetch('/schedules/ai/parse', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                body: JSON.stringify({ raw_text: rawAiText }),
            });
            const json = await res.json();
            if (res.ok && json.ok && json.data) {
                const p = json.data;
                setData((prev) => ({
                    ...prev,
                    title: p.title || prev.title,
                    speaker: p.speaker ?? prev.speaker,
                    kitab: p.kitab ?? prev.kitab,
                    type: p.type === 'dauroh' ? 'dauroh' : p.type === 'spesial' ? 'spesial' : 'rutin',
                    day_of_week: p.day_of_week || prev.day_of_week,
                    schedule_date: p.schedule_date || prev.schedule_date,
                    start_time: p.start_time || prev.start_time,
                    end_time: p.end_time || prev.end_time,
                    location: p.location || prev.location,
                    maps_url: p.maps_url || prev.maps_url,
                    notes: p.notes || p.summary || prev.notes,
                }));
                toast.success('Jadwal berhasil diisi otomatis oleh AI!');
            } else {
                toast.error(json.message || 'Gagal mengekstrak jadwal dengan AI.');
            }
        } catch {
            toast.error('Tidak dapat menghubungi layanan AI.');
        } finally {
            setParsingAi(false);
        }
    };

    const handleGenerateSummary = async () => {
        setSummaryOpen(true);
        setSummaryLoading(true);
        setSummaryText('');
        try {
            const res = await fetch('/schedules/ai/summary', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });
            const json = await res.json();
            if (res.ok && json.ok) {
                setSummaryText(json.summary || '');
            } else {
                setSummaryText('');
                toast.error(json.message || 'Gagal membuat ringkasan AI.');
            }
        } catch {
            toast.error('Tidak dapat menghubungi layanan AI.');
        } finally {
            setSummaryLoading(false);
        }
    };

    const handleCopySummary = async () => {
        try {
            await navigator.clipboard.writeText(summaryText);
            setCopiedSummary(true);
            toast.success('Ringkasan disalin!');
            setTimeout(() => setCopiedSummary(false), 2000);
        } catch {
            toast.error('Gagal menyalin teks.');
        }
    };

    const visible = schedules.filter((s) => filterType === 'all' || s.type === filterType);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Jadwal Kajian" />

            <div className="flex min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Jadwal Kajian</h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola jadwal kajian rutin mingguan maupun tabligh akbar / kajian spesial.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <div className="inline-flex rounded-lg bg-muted p-0.5">
                            {(['all', 'rutin', 'spesial', 'dauroh'] as const).map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setFilterType(t)}
                                    className={cn(
                                        'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                                        filterType === t ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {t === 'all' ? 'Semua' : t}
                                </button>
                            ))}
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={handleGenerateSummary}
                            disabled={!aiReady}
                            title={aiReady ? 'Buat ringkasan jadwal siap kirim WA' : 'Aktifkan AI BYOK di Pengaturan Situs terlebih dahulu'}
                            className="gap-1.5"
                        >
                            <Sparkles className="size-4 text-primary" /> Ringkasan AI
                        </Button>
                        <Button size="sm" onClick={openCreate} className="gap-1.5">
                            <Plus className="size-4" /> Tambah Jadwal
                        </Button>
                    </div>
                </div>

                {visible.length === 0 ? (
                    <Card className="border-dashed">
                        <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                            <CalendarDays className="size-10 text-muted-foreground/30" />
                            <div className="space-y-1">
                                <p className="text-sm font-medium">Belum ada jadwal kajian</p>
                                <p className="text-xs text-muted-foreground">Tambahkan jadwal kajian rutin atau kajian spesial baru.</p>
                            </div>
                            <Button size="sm" variant="outline" onClick={openCreate} className="gap-1.5">
                                <Plus className="size-3.5" /> Tambah Sekarang
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {visible.map((item) => (
                            <Card
                                key={item.id}
                                className={cn(
                                    'flex min-w-0 flex-col overflow-hidden transition-opacity',
                                    !item.is_active && 'opacity-60',
                                )}
                            >
                                <CardContent className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                                    {(item.image_url || item.image) && (
                                        <div className="bg-muted overflow-hidden rounded-lg border">
                                            <img
                                                src={item.image_url || `/storage/${item.image}`}
                                                alt={item.title}
                                                loading="lazy"
                                                className="h-32 w-full object-cover"
                                            />
                                        </div>
                                    )}
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    'text-[10px] font-semibold uppercase',
                                                    item.type === 'dauroh'
                                                        ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400'
                                                        : item.type === 'spesial'
                                                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                                          : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                                                )}
                                            >
                                                {item.type}
                                            </Badge>
                                            {!item.is_active && <Badge variant="secondary" className="text-[10px]">Nonaktif</Badge>}
                                        </div>
                                        <Switch checked={item.is_active} onCheckedChange={() => handleToggle(item)} />
                                    </div>

                                    <div className="space-y-1">
                                        <h3 className="line-clamp-2 text-base font-bold leading-snug">{item.title}</h3>
                                        {item.speaker && (
                                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                <UserRound className="size-3.5 shrink-0" />
                                                <span className="truncate">{item.speaker}</span>
                                            </p>
                                        )}
                                        {item.kitab && (
                                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                <BookOpen className="size-3.5 shrink-0" />
                                                <span className="truncate">{item.kitab}</span>
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-auto space-y-1.5 rounded-lg border bg-muted/40 p-3 text-xs">
                                        <p className="flex items-center gap-1.5 font-medium">
                                            <CalendarDays className="size-3.5 shrink-0 text-primary" />
                                            {item.type === 'rutin' ? `Setiap ${item.day_of_week || '-'}` : item.schedule_date || '-'}
                                        </p>
                                        {(item.start_time || item.end_time) && (
                                            <p className="flex items-center gap-1.5 text-muted-foreground">
                                                <Clock className="size-3.5 shrink-0" />
                                                {item.start_time || '?'} – {item.end_time || 'Selesai'} WITA
                                            </p>
                                        )}
                                        {item.location && (
                                            <p className="flex items-center gap-1.5 text-muted-foreground">
                                                <MapPin className="size-3.5 shrink-0" />
                                                <span className="truncate">{item.location}</span>
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t pt-3">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-8 gap-1 text-xs"
                                            onClick={async () => {
                                                try {
                                                    await navigator.clipboard.writeText(formatScheduleWaText(item));
                                                    setCopiedScheduleId(item.id);
                                                    toast.success('Pengumuman WA disalin!');
                                                    setTimeout(() => setCopiedScheduleId((p) => (p === item.id ? null : p)), 2000);
                                                } catch {
                                                    toast.error('Gagal menyalin teks.');
                                                }
                                            }}
                                        >
                                            {copiedScheduleId === item.id ? (
                                                <Check className="size-3 text-emerald-600" />
                                            ) : (
                                                <Copy className="size-3" />
                                            )}
                                            WA
                                        </Button>
                                        <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => openEdit(item)}>
                                            <Pencil className="size-3" /> Edit
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-8 gap-1 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                                            onClick={() => handleDelete(item)}
                                        >
                                            <Trash2 className="size-3" /> Hapus
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-1.5rem)] overflow-y-auto sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>{editing ? 'Edit Jadwal Kajian' : 'Tambah Jadwal Kajian'}</DialogTitle>
                            <DialogDescription>Isi informasi kajian untuk ditampilkan kepada jamaah.</DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/[0.03] p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                                        <Sparkles className="size-3.5" /> Isi Otomatis dengan AI (BYOK)
                                    </span>
                                    {!aiReady && (
                                        <Link href="/settings/site" className="text-[11px] underline text-muted-foreground hover:text-foreground">
                                            Atur API key
                                        </Link>
                                    )}
                                </div>
                                <Textarea
                                    rows={2}
                                    value={rawAiText}
                                    onChange={(e) => setRawAiText(e.target.value)}
                                    disabled={!aiReady}
                                    placeholder={
                                        aiReady
                                            ? 'Tempel teks pengumuman kajian WA/poster di sini...'
                                            : 'Aktifkan AI BYOK di Pengaturan Situs untuk menggunakan fitur ini.'
                                    }
                                    className="text-xs"
                                />
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    disabled={!aiReady || parsingAi || !rawAiText.trim()}
                                    onClick={handleParseWithAi}
                                    className="h-8 w-full gap-1.5 text-xs sm:w-auto"
                                >
                                    {parsingAi ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                                    {parsingAi ? 'Meringkas...' : 'Ringkas & Isi Form'}
                                </Button>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="title">Judul / Tema Kajian</Label>
                                <Input id="title" value={data.title} onChange={(e) => setData('title', e.target.value)} required />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="speaker">Pemateri / Ustadz</Label>
                                    <Input id="speaker" value={data.speaker} onChange={(e) => setData('speaker', e.target.value)} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="kitab">Kitab (Opsional)</Label>
                                    <Input id="kitab" value={data.kitab} onChange={(e) => setData('kitab', e.target.value)} />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="type">Jenis Jadwal</Label>
                                    <select
                                        id="type"
                                        value={data.type}
                                        onChange={(e) => setData('type', e.target.value as 'rutin' | 'spesial' | 'dauroh')}
                                        className="h-9 rounded-md border bg-background px-3 text-sm"
                                    >
                                        <option value="rutin">Rutin Mingguan</option>
                                        <option value="spesial">Spesial / Tabligh Akbar</option>
                                        <option value="dauroh">Dauroh</option>
                                    </select>
                                </div>

                                {data.type === 'rutin' ? (
                                    <div className="grid gap-2">
                                        <Label htmlFor="day_of_week">Hari</Label>
                                        <select
                                            id="day_of_week"
                                            value={data.day_of_week}
                                            onChange={(e) => setData('day_of_week', e.target.value)}
                                            className="h-9 rounded-md border bg-background px-3 text-sm"
                                        >
                                            {DAYS.map((d) => (
                                                <option key={d} value={d}>
                                                    {d}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ) : (
                                    <div className="grid gap-2">
                                        <Label htmlFor="schedule_date">Tanggal</Label>
                                        <Input
                                            id="schedule_date"
                                            type="date"
                                            value={data.schedule_date}
                                            onChange={(e) => setData('schedule_date', e.target.value)}
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="start_time">Jam Mulai (WITA)</Label>
                                    <Input id="start_time" placeholder="18:30" value={data.start_time} onChange={(e) => setData('start_time', e.target.value)} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="end_time">Jam Selesai (Opsional)</Label>
                                    <Input id="end_time" placeholder="20:00" value={data.end_time} onChange={(e) => setData('end_time', e.target.value)} />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="location">Lokasi / Masjid</Label>
                                <Input id="location" value={data.location} onChange={(e) => setData('location', e.target.value)} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="maps_url">Link Google Maps (Opsional)</Label>
                                <Input id="maps_url" placeholder="https://maps.google.com/..." value={data.maps_url} onChange={(e) => setData('maps_url', e.target.value)} />
                                <InputError message={errors.maps_url} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="notes">Catatan (Opsional)</Label>
                                <Textarea id="notes" rows={2} value={data.notes} onChange={(e) => setData('notes', e.target.value)} />
                            </div>

                            <div className="grid gap-2">
                                <Label>Foto / Poster Kajian (Opsional)</Label>
                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="hidden"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0] || null;
                                        if (!f) return;
                                        setImageFile(f);
                                        setRemoveImage(false);
                                        setImageError(undefined);
                                        setImagePreview(URL.createObjectURL(f));
                                    }}
                                />
                                {imagePreview ? (
                                    <div className="relative overflow-hidden rounded-lg border bg-muted">
                                        <img src={imagePreview} alt="Preview poster" className="max-h-48 w-full object-contain" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setImageFile(null);
                                                setImagePreview(null);
                                                setRemoveImage(true);
                                                if (imageInputRef.current) imageInputRef.current.value = '';
                                            }}
                                            className="absolute right-2 top-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
                                            aria-label="Hapus foto"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => imageInputRef.current?.click()}
                                        className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed py-5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                                    >
                                        <ImagePlus className="size-6 opacity-60" />
                                        <span>Klik untuk unggah poster / foto kajian (JPG, PNG, WebP)</span>
                                    </button>
                                )}
                                <InputError message={imageError} />
                            </div>

                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <Label htmlFor="is_active" className="cursor-pointer">
                                    Aktif / Tampilkan
                                </Label>
                                <Switch
                                    id="is_active"
                                    checked={data.is_active}
                                    onCheckedChange={(v) => setData('is_active', v)}
                                />
                            </div>

                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                    Batal
                                </Button>
                                <Button type="submit" disabled={saving || processing}>
                                    {saving || processing ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Jadwal'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* AI Weekly Summary Dialog */}
                <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
                    <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-1.5rem)] overflow-y-auto sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Sparkles className="size-4 text-primary" />
                                Ringkasan Jadwal Kajian (AI)
                            </DialogTitle>
                            <DialogDescription>
                                Format siap salin untuk dibagikan ke WhatsApp atau media sosial.
                            </DialogDescription>
                        </DialogHeader>

                        {summaryLoading ? (
                            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                                <Loader2 className="size-4 animate-spin" /> Menyusun ringkasan...
                            </div>
                        ) : summaryText ? (
                            <Textarea
                                rows={12}
                                value={summaryText}
                                onChange={(e) => setSummaryText(e.target.value)}
                                className="font-sans text-sm leading-relaxed"
                            />
                        ) : (
                            <div className="py-10 text-center text-sm text-muted-foreground">
                                Tidak ada ringkasan tersedia. Pastikan jadwal aktif ada dan API key AI valid.
                            </div>
                        )}

                        <DialogFooter className="gap-2">
                            <Button type="button" variant="outline" onClick={() => setSummaryOpen(false)}>
                                Tutup
                            </Button>
                            <Button
                                type="button"
                                disabled={!summaryText || summaryLoading}
                                onClick={handleCopySummary}
                                className="gap-1.5"
                            >
                                {copiedSummary ? <Check className="size-4" /> : <Copy className="size-4" />}
                                {copiedSummary ? 'Disalin' : 'Salin Teks'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
}
