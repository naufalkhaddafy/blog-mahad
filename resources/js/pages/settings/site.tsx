import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { DatabaseBackup, Eye, EyeOff, Globe, KeyRound, Loader2, Megaphone, Save, Share2, Sparkles, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';
import { toast } from 'sonner';

interface SiteSettingsData {
    site_name: string;
    site_tagline: string;
    contact_whatsapp: string;
    contact_email: string;
    social_instagram: string;
    social_youtube: string;
    social_telegram: string;
    whatsapp_channel_url: string;
    announcement_enabled: string;
    announcement_text: string;
    announcement_url: string;
    quran_promo_enabled: string;
    stream_youtube_url: string;
}

interface AiSettingsMeta {
    ai_enabled: boolean;
    ai_provider: 'gemini' | 'openai' | 'groq' | 'openrouter' | 'custom';
    ai_base_url: string;
    ai_model: string;
    ai_system_prompt: string;
    has_ai_api_key: boolean;
    ai_api_key_hint: string;
}

interface BackupSettingsData {
    auto_enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    day_of_week: number;
    time_wita: string;
    include_recordings: boolean;
    retention_count: number;
}

interface LastBackupMeta {
    file_name: string;
    size_bytes: number;
    created_at: string;
}

interface BackupJobStatusMeta {
    status: 'queued' | 'running' | 'completed' | 'failed';
    step?: string;
    error?: string | null;
}

const formatBackupBytes = (bytes: number) => {
    if (bytes <= 0) return '0 B';
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(2)} MB`;
    return `${(bytes / 1073741824).toFixed(2)} GB`;
};

const DAY_OPTIONS = [
    { value: 0, label: 'Ahad (Minggu)' },
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
];

const PROVIDER_DEFAULTS: Record<AiSettingsMeta['ai_provider'], { label: string; model: string; placeholder: string }> = {
    gemini: { label: 'Google Gemini', model: 'gemini-2.0-flash', placeholder: 'AIza...' },
    openai: { label: 'OpenAI', model: 'gpt-4o-mini', placeholder: 'sk-...' },
    groq: { label: 'Groq', model: 'llama-3.3-70b-versatile', placeholder: 'gsk_...' },
    openrouter: { label: 'OpenRouter', model: 'openai/gpt-4o-mini', placeholder: 'sk-or-...' },
    custom: { label: 'Custom (OpenAI-Compatible)', model: 'gpt-4o-mini', placeholder: 'Bearer key...' },
};

const getXsrfToken = () => {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Pengaturan Situs', href: '/settings/site' },
];

export default function SiteSettings({
    settings,
    aiSettings = null,
    backupSettings = null,
    lastBackup = null,
    backupJobStatus = null,
    canManageAi = false,
}: {
    settings: SiteSettingsData;
    aiSettings?: AiSettingsMeta | null;
    backupSettings?: BackupSettingsData | null;
    lastBackup?: LastBackupMeta | null;
    backupJobStatus?: BackupJobStatusMeta | null;
    canManageAi?: boolean;
}) {
    const [triggeringBackup, setTriggeringBackup] = useState(false);
    const [showKey, setShowKey] = useState(false);
    const [testingAi, setTestingAi] = useState(false);
    const [aiTestMsg, setAiTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

    const { data, setData, put, processing, errors, isDirty } = useForm({
        site_name: settings.site_name ?? '',
        site_tagline: settings.site_tagline ?? '',
        contact_whatsapp: settings.contact_whatsapp ?? '',
        contact_email: settings.contact_email ?? '',
        social_instagram: settings.social_instagram ?? '',
        social_youtube: settings.social_youtube ?? '',
        social_telegram: settings.social_telegram ?? '',
        whatsapp_channel_url: settings.whatsapp_channel_url ?? '',
        announcement_enabled: settings.announcement_enabled === '1',
        announcement_text: settings.announcement_text ?? '',
        announcement_url: settings.announcement_url ?? '',
        quran_promo_enabled: settings.quran_promo_enabled !== '0',
        stream_youtube_url: settings.stream_youtube_url ?? '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put('/settings/site', {
            preserveScroll: true,
            onSuccess: () => toast.success('Pengaturan situs berhasil disimpan'),
            onError: () => toast.error('Periksa kembali isian formulir'),
        });
    };

    const aiForm = useForm({
        ai_enabled: aiSettings?.ai_enabled ?? false,
        ai_provider: (aiSettings?.ai_provider ?? 'gemini') as AiSettingsMeta['ai_provider'],
        ai_base_url: aiSettings?.ai_base_url ?? '',
        ai_model: aiSettings?.ai_model ?? 'gemini-2.0-flash',
        ai_api_key: '',
        ai_system_prompt: aiSettings?.ai_system_prompt ?? '',
    });

    const submitAi: FormEventHandler = (e) => {
        e.preventDefault();
        setAiTestMsg(null);
        aiForm.put('/settings/site/ai', {
            preserveScroll: true,
            onSuccess: () => {
                aiForm.setData('ai_api_key', '');
                toast.success('Pengaturan AI BYOK berhasil disimpan');
            },
            onError: () => toast.error('Gagal menyimpan pengaturan AI'),
        });
    };

    const handleClearKey = () => {
        if (!confirm('Hapus API key AI yang tersimpan?')) return;
        router.delete('/settings/site/ai/key', {
            preserveScroll: true,
            onSuccess: () => toast.success('API key AI dihapus'),
        });
    };

    const handleTestAi = async () => {
        setTestingAi(true);
        setAiTestMsg(null);
        try {
            const res = await fetch('/settings/site/ai/test', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });
            const json = await res.json();
            if (res.ok && json.ok) {
                setAiTestMsg({ ok: true, text: json.message });
                toast.success('Koneksi AI berhasil!');
            } else {
                setAiTestMsg({ ok: false, text: json.message || 'Tes koneksi AI gagal.' });
                toast.error(json.message || 'Tes koneksi AI gagal.');
            }
        } catch {
            setAiTestMsg({ ok: false, text: 'Tidak dapat menghubungi server.' });
        } finally {
            setTestingAi(false);
        }
    };

    const backupForm = useForm<BackupSettingsData>({
        auto_enabled: backupSettings?.auto_enabled ?? true,
        frequency: backupSettings?.frequency ?? 'weekly',
        day_of_week: backupSettings?.day_of_week ?? 0,
        time_wita: backupSettings?.time_wita ?? '02:00',
        include_recordings: backupSettings?.include_recordings ?? false,
        retention_count: backupSettings?.retention_count ?? 4,
    });

    const submitBackup: FormEventHandler = (e) => {
        e.preventDefault();
        backupForm.put('/settings/site/backup', {
            preserveScroll: true,
            onSuccess: () => toast.success('Pengaturan backup otomatis disimpan!'),
            onError: () => toast.error('Periksa kembali pengaturan backup.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pengaturan Situs" />

            <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
                <Heading
                    title="Pengaturan Situs"
                    description="Kelola identitas website, kontak, media sosial, pengumuman publik, dan integrasi AI tanpa deploy ulang."
                />

                <form onSubmit={submit} className="space-y-6">

                    <Card>
                        <CardHeader className="pb-4">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Globe className="size-4 text-primary" />
                                Identitas &amp; Kontak
                            </CardTitle>
                            <CardDescription>Informasi dasar yang tampil di website publik</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="site_name">Nama Situs</Label>
                                <Input
                                    id="site_name"
                                    value={data.site_name}
                                    onChange={(e) => setData('site_name', e.target.value)}
                                />
                                <InputError message={errors.site_name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="site_tagline">Tagline / Deskripsi Singkat</Label>
                                <Textarea
                                    id="site_tagline"
                                    rows={2}
                                    value={data.site_tagline}
                                    onChange={(e) => setData('site_tagline', e.target.value)}
                                />
                                <InputError message={errors.site_tagline} />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="contact_whatsapp">No. WhatsApp</Label>
                                    <Input
                                        id="contact_whatsapp"
                                        placeholder="62812..."
                                        value={data.contact_whatsapp}
                                        onChange={(e) => setData('contact_whatsapp', e.target.value)}
                                    />
                                    <InputError message={errors.contact_whatsapp} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="contact_email">Email Kontak</Label>
                                    <Input
                                        id="contact_email"
                                        type="email"
                                        placeholder="info@kajianislamsangatta.com"
                                        value={data.contact_email}
                                        onChange={(e) => setData('contact_email', e.target.value)}
                                    />
                                    <InputError message={errors.contact_email} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-4">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Share2 className="size-4 text-primary" />
                                Media Sosial &amp; Live
                            </CardTitle>
                            <CardDescription>Tautan kanal dakwah resmi</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="social_instagram">Instagram URL</Label>
                                    <Input
                                        id="social_instagram"
                                        placeholder="https://instagram.com/..."
                                        value={data.social_instagram}
                                        onChange={(e) => setData('social_instagram', e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="social_youtube">YouTube URL</Label>
                                    <Input
                                        id="social_youtube"
                                        placeholder="https://youtube.com/..."
                                        value={data.social_youtube}
                                        onChange={(e) => setData('social_youtube', e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="social_telegram">Telegram URL</Label>
                                    <Input
                                        id="social_telegram"
                                        placeholder="https://t.me/..."
                                        value={data.social_telegram}
                                        onChange={(e) => setData('social_telegram', e.target.value)}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="whatsapp_channel_url">Link Channel WhatsApp</Label>
                                    <Input
                                        id="whatsapp_channel_url"
                                        placeholder="https://whatsapp.com/channel/..."
                                        value={data.whatsapp_channel_url}
                                        onChange={(e) => setData('whatsapp_channel_url', e.target.value)}
                                    />
                                    <InputError message={errors.whatsapp_channel_url} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="stream_youtube_url">Link Live YouTube</Label>
                                    <Input
                                        id="stream_youtube_url"
                                        placeholder="https://youtube.com/live/..."
                                        value={data.stream_youtube_url}
                                        onChange={(e) => setData('stream_youtube_url', e.target.value)}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-4">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Megaphone className="size-4 text-primary" />
                                Pengumuman &amp; Tampilan Publik
                            </CardTitle>
                            <CardDescription>Banner informasi opsional di halaman utama dan modal promo Al-Qur&apos;an</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                <div>
                                    <p className="text-sm font-medium">Aktifkan Pengumuman Beranda</p>
                                    <p className="text-xs text-muted-foreground">Menampilkan info singkat di atas halaman publik</p>
                                </div>
                                <Switch
                                    checked={data.announcement_enabled}
                                    onCheckedChange={(v) => setData('announcement_enabled', v)}
                                />
                            </div>

                            {data.announcement_enabled && (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="announcement_text">Teks Pengumuman</Label>
                                        <Input
                                            id="announcement_text"
                                            placeholder="Tabligh Akbar Ahad depan pukul 09.00 WITA"
                                            value={data.announcement_text}
                                            onChange={(e) => setData('announcement_text', e.target.value)}
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="announcement_url">Link Tujuan (Opsional)</Label>
                                        <Input
                                            id="announcement_url"
                                            placeholder="/belajar-islam atau https://..."
                                            value={data.announcement_url}
                                            onChange={(e) => setData('announcement_url', e.target.value)}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                <div>
                                    <p className="text-sm font-medium">Modal Promo Al-Qur&apos;an Digital</p>
                                    <p className="text-xs text-muted-foreground">Tampilkan ajakan membuka fitur /al-quran</p>
                                </div>
                                <Switch
                                    checked={data.quran_promo_enabled}
                                    onCheckedChange={(v) => setData('quran_promo_enabled', v)}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex items-center justify-end gap-3">
                        {isDirty && <span className="text-xs text-amber-600 dark:text-amber-400">Ada perubahan belum disimpan</span>}
                        <Button type="submit" disabled={processing} className="gap-1.5">
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                        </Button>
                    </div>
                </form>

                {canManageAi && aiSettings && (
                    <form onSubmit={submitAi} className="mt-8 space-y-4 border-t pt-6">
                        <Card className="border-primary/25">
                            <CardHeader className="pb-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <Sparkles className="size-4 text-primary" />
                                            AI BYOK (Ringkasan Jadwal Kajian)
                                        </CardTitle>
                                        <CardDescription>
                                            Bring Your Own Key — gunakan API key sendiri (disimpan terenkripsi, tidak pernah dikirim ke publik).
                                        </CardDescription>
                                    </div>
                                    <Badge variant={aiSettings.has_ai_api_key ? 'outline' : 'secondary'} className="gap-1 font-mono text-[10px]">
                                        <KeyRound className="size-3" />
                                        {aiSettings.has_ai_api_key ? `Key: ${aiSettings.ai_api_key_hint}` : 'Belum ada key'}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                    <div>
                                        <p className="text-sm font-medium">Aktifkan Fitur AI di Jadwal Kajian</p>
                                        <p className="text-xs text-muted-foreground">
                                            Ekstrak pengumuman WA ke form jadwal &amp; buat ringkasan broadcast otomatis
                                        </p>
                                    </div>
                                    <Switch
                                        checked={aiForm.data.ai_enabled}
                                        onCheckedChange={(v) => aiForm.setData('ai_enabled', v)}
                                    />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="ai_provider">Provider AI</Label>
                                        <select
                                            id="ai_provider"
                                            value={aiForm.data.ai_provider}
                                            onChange={(e) => {
                                                const next = e.target.value as AiSettingsMeta['ai_provider'];
                                                aiForm.setData((prev) => ({
                                                    ...prev,
                                                    ai_provider: next,
                                                    ai_model: PROVIDER_DEFAULTS[next].model,
                                                }));
                                            }}
                                            className="h-9 rounded-md border bg-background px-3 text-sm"
                                        >
                                            {Object.entries(PROVIDER_DEFAULTS).map(([key, meta]) => (
                                                <option key={key} value={key}>
                                                    {meta.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="ai_model">Model</Label>
                                        <Input
                                            id="ai_model"
                                            placeholder={PROVIDER_DEFAULTS[aiForm.data.ai_provider].model}
                                            value={aiForm.data.ai_model}
                                            onChange={(e) => aiForm.setData('ai_model', e.target.value)}
                                        />
                                        <InputError message={aiForm.errors.ai_model} />
                                    </div>
                                </div>

                                {aiForm.data.ai_provider === 'custom' && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="ai_base_url">Base URL (OpenAI-Compatible)</Label>
                                        <Input
                                            id="ai_base_url"
                                            placeholder="https://api.example.com/v1"
                                            value={aiForm.data.ai_base_url}
                                            onChange={(e) => aiForm.setData('ai_base_url', e.target.value)}
                                        />
                                        <InputError message={aiForm.errors.ai_base_url} />
                                    </div>
                                )}

                                <div className="grid gap-2">
                                    <Label htmlFor="ai_api_key">
                                        API Key {aiSettings.has_ai_api_key && <span className="text-xs font-normal text-muted-foreground">(kosongkan untuk mempertahankan key lama)</span>}
                                    </Label>
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Input
                                                id="ai_api_key"
                                                type={showKey ? 'text' : 'password'}
                                                autoComplete="new-password"
                                                placeholder={PROVIDER_DEFAULTS[aiForm.data.ai_provider].placeholder}
                                                value={aiForm.data.ai_api_key}
                                                onChange={(e) => aiForm.setData('ai_api_key', e.target.value)}
                                                className="pr-9 font-mono text-xs"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowKey((s) => !s)}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                                aria-label="Tampilkan API key"
                                            >
                                                {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                            </button>
                                        </div>
                                        {aiSettings.has_ai_api_key && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                onClick={handleClearKey}
                                                title="Hapus API key tersimpan"
                                                className="shrink-0 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                    <InputError message={aiForm.errors.ai_api_key} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="ai_system_prompt">Instruksi Tambahan (Opsional)</Label>
                                    <Textarea
                                        id="ai_system_prompt"
                                        rows={2}
                                        placeholder="Contoh: Gunakan gaya bahasa ramah, selalu cantumkan zona waktu WITA."
                                        value={aiForm.data.ai_system_prompt}
                                        onChange={(e) => aiForm.setData('ai_system_prompt', e.target.value)}
                                    />
                                </div>

                                {aiTestMsg && (
                                    <div
                                        className={`rounded-lg border px-3 py-2 text-xs ${
                                            aiTestMsg.ok
                                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                                : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400'
                                        }`}
                                    >
                                        {aiTestMsg.text}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleTestAi}
                                        disabled={testingAi || !aiSettings.has_ai_api_key}
                                        className="gap-1.5"
                                    >
                                        {testingAi ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                                        Test Koneksi AI
                                    </Button>
                                    <Button type="submit" disabled={aiForm.processing} className="gap-1.5">
                                        <Save className="size-4" />
                                        {aiForm.processing ? 'Menyimpan...' : 'Simpan Config AI'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </form>
                )}

                {canManageAi && backupSettings && (
                    <form onSubmit={submitBackup} className="mt-8 space-y-4 border-t pt-6">
                        <Card>
                            <CardHeader className="pb-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <DatabaseBackup className="size-4 text-primary" />
                                            Backup Otomatis (.tar.gz)
                                        </CardTitle>
                                        <CardDescription>
                                            Jadwalkan arsip backup database &amp; media otomatis lewat queue Horizon (zona waktu WITA).
                                        </CardDescription>
                                    </div>
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href="/backup">Kelola Arsip Backup</Link>
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0 space-y-0.5 text-xs">
                                        <p className="font-semibold text-foreground">Status Backup Terakhir</p>
                                        {backupJobStatus && (backupJobStatus.status === 'queued' || backupJobStatus.status === 'running') ? (
                                            <p className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                                                <Loader2 className="size-3.5 animate-spin" />
                                                Sedang berjalan: {backupJobStatus.step || 'Memproses...'}
                                            </p>
                                        ) : lastBackup ? (
                                            <p className="truncate text-muted-foreground">
                                                <span className="font-mono text-foreground">{lastBackup.file_name}</span>
                                                {' • '}
                                                {formatBackupBytes(lastBackup.size_bytes)}
                                                {' • '}
                                                {new Date(lastBackup.created_at).toLocaleString('id-ID', {
                                                    timeZone: 'Asia/Makassar',
                                                    dateStyle: 'medium',
                                                    timeStyle: 'short',
                                                })}{' '}
                                                WITA
                                            </p>
                                        ) : (
                                            <p className="text-muted-foreground">Belum ada arsip backup `.tar.gz`.</p>
                                        )}
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        disabled={
                                            triggeringBackup ||
                                            backupJobStatus?.status === 'queued' ||
                                            backupJobStatus?.status === 'running'
                                        }
                                        onClick={() => {
                                            setTriggeringBackup(true);
                                            router.post(
                                                '/backup/create',
                                                { include_recordings: backupForm.data.include_recordings },
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () => toast.success('Backup dijadwalkan di queue Horizon!'),
                                                    onError: () => toast.error('Gagal menjadwalkan backup.'),
                                                    onFinish: () => setTriggeringBackup(false),
                                                },
                                            );
                                        }}
                                        className="shrink-0 gap-1.5"
                                    >
                                        {triggeringBackup ? <Loader2 className="size-3.5 animate-spin" /> : <DatabaseBackup className="size-3.5" />}
                                        Backup Sekarang
                                    </Button>
                                </div>

                                <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                    <div>
                                        <p className="text-sm font-medium">Aktifkan Backup Otomatis</p>
                                        <p className="text-xs text-muted-foreground">
                                            Menjalankan CreateBackupJob sesuai jadwal di bawah secara otomatis.
                                        </p>
                                    </div>
                                    <Switch
                                        checked={backupForm.data.auto_enabled}
                                        onCheckedChange={(v) => backupForm.setData('auto_enabled', v)}
                                    />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div className="grid gap-2">
                                        <Label htmlFor="backup_frequency">Frekuensi</Label>
                                        <select
                                            id="backup_frequency"
                                            value={backupForm.data.frequency}
                                            onChange={(e) =>
                                                backupForm.setData(
                                                    'frequency',
                                                    e.target.value as BackupSettingsData['frequency'],
                                                )
                                            }
                                            className="h-9 rounded-md border bg-background px-3 text-sm"
                                        >
                                            <option value="daily">Harian</option>
                                            <option value="weekly">Mingguan</option>
                                            <option value="monthly">Bulanan (Tanggal 1)</option>
                                        </select>
                                        <InputError message={backupForm.errors.frequency} />
                                    </div>

                                    {backupForm.data.frequency === 'weekly' && (
                                        <div className="grid gap-2">
                                            <Label htmlFor="backup_day_of_week">Hari</Label>
                                            <select
                                                id="backup_day_of_week"
                                                value={backupForm.data.day_of_week}
                                                onChange={(e) =>
                                                    backupForm.setData('day_of_week', Number(e.target.value))
                                                }
                                                className="h-9 rounded-md border bg-background px-3 text-sm"
                                            >
                                                {DAY_OPTIONS.map((d) => (
                                                    <option key={d.value} value={d.value}>
                                                        {d.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <InputError message={backupForm.errors.day_of_week} />
                                        </div>
                                    )}

                                    <div className="grid gap-2">
                                        <Label htmlFor="backup_time_wita">Jam Eksekusi (WITA)</Label>
                                        <Input
                                            id="backup_time_wita"
                                            type="time"
                                            value={backupForm.data.time_wita}
                                            onChange={(e) => backupForm.setData('time_wita', e.target.value)}
                                        />
                                        <InputError message={backupForm.errors.time_wita} />
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="backup_retention_count">Retensi (Simpan N Backup Terbaru)</Label>
                                        <Input
                                            id="backup_retention_count"
                                            type="number"
                                            min={1}
                                            max={30}
                                            value={backupForm.data.retention_count}
                                            onChange={(e) =>
                                                backupForm.setData(
                                                    'retention_count',
                                                    Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                                                )
                                            }
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Arsip `.tar.gz` yang lebih lama otomatis dihapus setelah backup baru selesai.
                                        </p>
                                        <InputError message={backupForm.errors.retention_count} />
                                    </div>

                                    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                        <div>
                                            <p className="text-sm font-medium">Sertakan Rekaman Audio</p>
                                            <p className="text-xs text-muted-foreground">
                                                Hati-hati: ukuran file arsip bisa jauh lebih besar jika diaktifkan.
                                            </p>
                                        </div>
                                        <Switch
                                            checked={backupForm.data.include_recordings}
                                            onCheckedChange={(v) =>
                                                backupForm.setData('include_recordings', v)
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end pt-2">
                                    <Button type="submit" disabled={backupForm.processing} className="gap-1.5">
                                        <Save className="size-4" />
                                        {backupForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan Backup'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}
