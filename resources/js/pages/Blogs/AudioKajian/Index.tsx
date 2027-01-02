import { EqualizerBars } from '@/components/blog/EqualizerBars';
import { Container } from '@/components/Container';
import { Skeleton } from '@/components/ui/skeleton';
import useRadio from '@/hooks/useRadio';
import BlogLayout from '@/layouts/BlogLayout';
import { extractSpeaker, parseRecordingTitle } from '@/lib/format';
import { BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import {
    ChevronDown,
    Download,
    Mic,
    Play,
    RotateCcw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Beranda', href: '/' },
    { title: 'Audio Kajian', href: '/audio' },
];

interface Recording {
    id: number;
    title: string;
    speaker?: string | null;
    kitab?: string | null;
    location?: string | null;
    type?: string | null;
    file_path: string;
    file_size: number;
    duration?: number | null;
    play_count?: number;
    created_at: string;
    updated_at?: string;
    created_at_formatted: string;
    year: string;
    channel: { name: string } | null;
}

const RECORDING_TYPES: Array<{ key: string; label: string }> = [
    { key: 'all', label: 'Semua' },
    { key: 'dauroh', label: 'Dauroh' },
    { key: 'khutbah', label: 'Khutbah' },
    { key: 'tahsin', label: 'Tahsin' },
];

interface FilterOption {
    key: string;
    label: string;
    count: number;
}

interface IndexProps {
    recordings: Record<string, Recording[]>;
    search: string;
}

const normalizeKey = (value?: string | null) =>
    (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

function formatFileSize(bytes: number): string {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function formatDuration(seconds?: number | null): string | null {
    if (!seconds || seconds <= 0) return null;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}j ${m}m`;
    if (m > 0) return `${m} mnt`;
    return `${Math.floor(seconds)} dtk`;
}

function buildDedupedOptions(
    list: Recording[],
    getter: (rec: Recording) => string | null | undefined,
): FilterOption[] {
    const groups = new Map<string, { count: number; variants: Map<string, number> }>();
    list.forEach((rec) => {
        const raw = (getter(rec) ?? '').trim();
        const key = normalizeKey(raw);
        if (!key) return;
        let group = groups.get(key);
        if (!group) {
            group = { count: 0, variants: new Map() };
            groups.set(key, group);
        }
        group.count += 1;
        group.variants.set(raw, (group.variants.get(raw) || 0) + 1);
    });

    return Array.from(groups.entries())
        .map(([key, g]) => {
            const bestLabel = Array.from(g.variants.entries()).sort((a, b) => b[1] - a[1])[0][0];
            return { key, label: bestLabel, count: g.count };
        })
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'id'));
}

const selectClass =
    'border-border bg-background text-foreground h-9 w-full min-w-0 rounded-xl border px-3 text-xs font-medium transition-colors focus:border-[var(--primary)] focus:outline-none';

const Index = ({ recordings, search }: IndexProps) => {
    const { setPlaylist, channel } = useRadio();
    const [searchQuery, setSearchQuery] = useState(search || '');
    const [selectedSpeaker, setSelectedSpeaker] = useState<string>('all');
    const [selectedType, setSelectedType] = useState<string>('all');
    const [selectedKitab, setSelectedKitab] = useState<string>('all');
    const [selectedLocation, setSelectedLocation] = useState<string>('all');
    const [selectedChannel, setSelectedChannel] = useState<string>('all');
    const [selectedYear, setSelectedYear] = useState<string>('all');
    const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'popular'>('newest');
    const [showFilters, setShowFilters] = useState(false);
    const [collapsedYears, setCollapsedYears] = useState<Record<string, boolean>>({});
    const [isSearching, setIsSearching] = useState(false);
    const isFirstRender = useRef(true);

    const rawYears = useMemo(
        () => Object.keys(recordings).sort((a, b) => Number(b) - Number(a)),
        [recordings],
    );
    const rawAllRecordings = useMemo(
        () => rawYears.flatMap((year) => recordings[year]),
        [rawYears, recordings],
    );

    const resolveSpeaker = (rec: Recording) =>
        (rec.speaker ?? '').trim() || extractSpeaker(rec.title);

    const speakerOptions = useMemo(
        () => buildDedupedOptions(rawAllRecordings, resolveSpeaker),
        [rawAllRecordings],
    );
    const kitabOptions = useMemo(
        () => buildDedupedOptions(rawAllRecordings, (r) => r.kitab),
        [rawAllRecordings],
    );
    const locationOptions = useMemo(
        () => buildDedupedOptions(rawAllRecordings, (r) => r.location),
        [rawAllRecordings],
    );
    const channelOptions = useMemo(
        () => buildDedupedOptions(rawAllRecordings, (r) => r.channel?.name),
        [rawAllRecordings],
    );

    const typeCounts = useMemo(() => {
        const counts: Record<string, number> = { all: rawAllRecordings.length };
        rawAllRecordings.forEach((rec) => {
            const t = rec.type || 'rutin';
            counts[t] = (counts[t] || 0) + 1;
        });
        return counts;
    }, [rawAllRecordings]);

    const activeDrawerCount = [
        selectedSpeaker !== 'all',
        selectedKitab !== 'all',
        selectedLocation !== 'all',
        selectedChannel !== 'all',
        selectedYear !== 'all',
    ].filter(Boolean).length;

    const hasAnyFilter =
        activeDrawerCount > 0 ||
        selectedType !== 'all' ||
        sortBy !== 'newest' ||
        searchQuery.trim() !== '';

    const resetFilters = () => {
        setSearchQuery('');
        setSelectedSpeaker('all');
        setSelectedType('all');
        setSelectedKitab('all');
        setSelectedLocation('all');
        setSelectedChannel('all');
        setSelectedYear('all');
        setSortBy('newest');
    };

    const activeChips = useMemo(() => {
        const chips: Array<{ id: string; label: string; onRemove: () => void }> = [];
        const findLabel = (opts: FilterOption[], key: string) =>
            opts.find((o) => o.key === key)?.label || key;

        if (selectedSpeaker !== 'all') {
            chips.push({
                id: 'speaker',
                label: findLabel(speakerOptions, selectedSpeaker),
                onRemove: () => setSelectedSpeaker('all'),
            });
        }
        if (selectedKitab !== 'all') {
            chips.push({
                id: 'kitab',
                label: `Kitab: ${findLabel(kitabOptions, selectedKitab)}`,
                onRemove: () => setSelectedKitab('all'),
            });
        }
        if (selectedLocation !== 'all') {
            chips.push({
                id: 'location',
                label: findLabel(locationOptions, selectedLocation),
                onRemove: () => setSelectedLocation('all'),
            });
        }
        if (selectedChannel !== 'all') {
            chips.push({
                id: 'channel',
                label: findLabel(channelOptions, selectedChannel),
                onRemove: () => setSelectedChannel('all'),
            });
        }
        if (selectedYear !== 'all') {
            chips.push({
                id: 'year',
                label: `Tahun ${selectedYear}`,
                onRemove: () => setSelectedYear('all'),
            });
        }
        return chips;
    }, [
        selectedSpeaker,
        selectedKitab,
        selectedLocation,
        selectedChannel,
        selectedYear,
        speakerOptions,
        kitabOptions,
        locationOptions,
        channelOptions,
    ]);

    const filteredRecordings = useMemo(() => {
        const next: Record<string, Recording[]> = {};
        rawYears.forEach((year) => {
            if (selectedYear !== 'all' && year !== selectedYear) return;
            const items = recordings[year].filter((rec) => {
                if (
                    selectedSpeaker !== 'all' &&
                    normalizeKey(resolveSpeaker(rec)) !== selectedSpeaker
                ) {
                    return false;
                }
                if (selectedType !== 'all' && (rec.type || 'rutin') !== selectedType) return false;
                if (selectedKitab !== 'all' && normalizeKey(rec.kitab) !== selectedKitab) {
                    return false;
                }
                if (
                    selectedLocation !== 'all' &&
                    normalizeKey(rec.location) !== selectedLocation
                ) {
                    return false;
                }
                if (
                    selectedChannel !== 'all' &&
                    normalizeKey(rec.channel?.name) !== selectedChannel
                ) {
                    return false;
                }
                return true;
            });
            if (items.length > 0) {
                const sorted = [...items].sort((a, b) => {
                    if (sortBy === 'popular') {
                        return (
                            (b.play_count || 0) - (a.play_count || 0) ||
                            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                        );
                    }
                    if (sortBy === 'oldest') {
                        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                    }
                    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                });
                next[year] = sorted;
            }
        });
        return next;
    }, [
        recordings,
        rawYears,
        selectedSpeaker,
        selectedType,
        selectedKitab,
        selectedLocation,
        selectedChannel,
        selectedYear,
        sortBy,
    ]);

    const years = Object.keys(filteredRecordings).sort((a, b) =>
        sortBy === 'oldest' ? Number(a) - Number(b) : Number(b) - Number(a),
    );
    const totalRecordings = years.reduce((sum, year) => sum + filteredRecordings[year].length, 0);
    const allRecordings = years.flatMap((year) => filteredRecordings[year]);

    const buildPlaylist = () =>
        allRecordings.map((rec) => ({
            id: rec.id,
            name: rec.title,
            file_path: rec.file_path,
            description: rec.channel?.name || 'Audio Kajian',
            type: 'recording' as const,
            image: '/assets/logo-kis-new.png',
            stats: {
                name: rec.title,
                listeners: 0,
                description: rec.created_at_formatted,
            },
        }));

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        const timeout = setTimeout(() => {
            setIsSearching(true);
            router.get(
                '/audio',
                { search: searchQuery || undefined },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    onFinish: () => setIsSearching(false),
                },
            );
        }, 400);
        return () => clearTimeout(timeout);
    }, [searchQuery]);

    const toggleYear = (year: string) => {
        setCollapsedYears((prev) => ({ ...prev, [year]: !prev[year] }));
    };

    const handlePlay = (rec: Recording) => {
        const playlist = buildPlaylist();
        const index = playlist.findIndex((r) => r.id === rec.id);
        setPlaylist(playlist, index >= 0 ? index : 0);
    };

    const isCurrentlyPlaying = (rec: Recording) =>
        channel?.id === rec.id && channel?.type === 'recording';

    return (
        <>
            <Head title="Audio Kajian - Kajian Islam Sangatta">
                <meta name="author" content="Kajian Islam Sangatta" />
                <meta name="robots" content="index, follow" />
                <meta
                    head-key="description"
                    name="description"
                    content="Dengarkan koleksi audio kajian Islam ilmiah dari para Asatidz. Tersedia rekaman kajian rutin dan dauroh dari Kajian Islam Sangatta."
                />
            </Head>

            {/* Clean Header + Compact Filter Card */}
            <section className="pt-8 pb-6 lg:pt-12">
                <Container className="max-w-5xl">
                    <div>
                        <div className="inline-flex items-center gap-2">
                            <span className="bg-gold inline-block h-1.5 w-1.5 rotate-45" />
                            <p className="text-gold-strong text-[11px] font-semibold tracking-[0.22em] uppercase">
                                Arsip Rekaman
                            </p>
                        </div>
                        <h1 className="font-heading text-foreground mt-2 text-3xl font-bold tracking-tight lg:text-4xl">
                            Audio Kajian
                        </h1>
                        <p className="text-muted-foreground mt-1.5 text-sm lg:text-base">
                            {totalRecordings} rekaman audio kajian ilmiah siap disimak dan diunduh.
                        </p>
                    </div>

                    {/* Unified sleek filter bar */}
                    <div className="border-border bg-card mt-5 rounded-2xl border p-3 shadow-xs">
                        {/* Top row: Search + Sort + Filter drawer toggle */}
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                                <input
                                    type="text"
                                    placeholder="Cari judul, ustadz, kitab, atau lokasi..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="border-border bg-background text-foreground placeholder:text-muted-foreground h-10 w-full rounded-xl border pr-9 pl-10 text-sm transition-colors focus:border-[var(--primary)] focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        aria-label="Hapus pencarian"
                                        onClick={() => setSearchQuery('')}
                                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1"
                                    >
                                        <X className="size-4" />
                                    </button>
                                )}
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                                <select
                                    aria-label="Urutkan Rekaman"
                                    value={sortBy}
                                    onChange={(e) =>
                                        setSortBy(e.target.value as 'newest' | 'oldest' | 'popular')
                                    }
                                    className="border-border bg-background text-foreground h-10 flex-1 rounded-xl border px-3 text-xs font-semibold transition-colors focus:border-[var(--primary)] focus:outline-none sm:w-36 sm:flex-none"
                                >
                                    <option value="newest">Terbaru</option>
                                    <option value="oldest">Terlama</option>
                                    <option value="popular">Terpopuler</option>
                                </select>

                                <button
                                    type="button"
                                    aria-expanded={showFilters}
                                    onClick={() => setShowFilters((v) => !v)}
                                    className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                                        showFilters || activeDrawerCount > 0
                                            ? 'border-primary bg-primary/10 text-primary'
                                            : 'border-border bg-background text-foreground hover:border-primary/40'
                                    }`}
                                >
                                    <SlidersHorizontal className="size-3.5" />
                                    <span>Filter</span>
                                    {activeDrawerCount > 0 && (
                                        <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[10px] leading-4">
                                            {activeDrawerCount}
                                        </span>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Subtle single row: type tabs */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="custom-scrollbar flex min-w-0 gap-1.5 overflow-x-auto">
                                {RECORDING_TYPES.filter(
                                    (t) => t.key === 'all' || (typeCounts[t.key] || 0) > 0,
                                ).map((t) => {
                                    const active = selectedType === t.key;
                                    return (
                                        <button
                                            key={t.key}
                                            type="button"
                                            onClick={() => setSelectedType(t.key)}
                                            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                                                active
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                                            }`}
                                        >
                                            <span>{t.label}</span>
                                            <span className="text-[11px] opacity-75">
                                                {typeCounts[t.key] || 0}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {hasAnyFilter && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="text-muted-foreground hover:text-foreground inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold transition-colors"
                                >
                                    <RotateCcw className="size-3" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>

                        {/* Collapsible advanced filter panel (both desktop & mobile) */}
                        {showFilters && (
                            <div className="border-border mt-3 grid grid-cols-1 gap-2.5 border-t pt-3 sm:grid-cols-2 lg:grid-cols-5">
                                <label className="block min-w-0 space-y-1">
                                    <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                        Pemateri
                                    </span>
                                    <select
                                        value={selectedSpeaker}
                                        onChange={(e) => setSelectedSpeaker(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="all">Semua Ustadz</option>
                                        {speakerOptions.map((o) => (
                                            <option key={o.key} value={o.key}>
                                                {o.label} ({o.count})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block min-w-0 space-y-1">
                                    <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                        Kitab
                                    </span>
                                    <select
                                        value={selectedKitab}
                                        onChange={(e) => setSelectedKitab(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="all">Semua Kitab</option>
                                        {kitabOptions.map((o) => (
                                            <option key={o.key} value={o.key}>
                                                {o.label} ({o.count})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block min-w-0 space-y-1">
                                    <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                        Lokasi
                                    </span>
                                    <select
                                        value={selectedLocation}
                                        onChange={(e) => setSelectedLocation(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="all">Semua Lokasi</option>
                                        {locationOptions.map((o) => (
                                            <option key={o.key} value={o.key}>
                                                {o.label} ({o.count})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block min-w-0 space-y-1">
                                    <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                        Channel
                                    </span>
                                    <select
                                        value={selectedChannel}
                                        onChange={(e) => setSelectedChannel(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="all">Semua Channel</option>
                                        {channelOptions.map((o) => (
                                            <option key={o.key} value={o.key}>
                                                {o.label} ({o.count})
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block min-w-0 space-y-1">
                                    <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                        Tahun
                                    </span>
                                    <select
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="all">Semua Tahun</option>
                                        {rawYears.map((y) => (
                                            <option key={y} value={y}>
                                                {y} ({recordings[y].length})
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                        )}
                    </div>

                    {/* Active filter chips (visible even when panel is closed) */}
                    {activeChips.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            {activeChips.map((chip) => (
                                <button
                                    key={chip.id}
                                    type="button"
                                    onClick={chip.onRemove}
                                    className="border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 inline-flex max-w-full cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors"
                                >
                                    <span className="truncate">{chip.label}</span>
                                    <X className="size-3 shrink-0" />
                                </button>
                            ))}
                        </div>
                    )}
                </Container>
            </section>

            {/* Recordings List */}
            <section className="pb-16">
                <Container className="max-w-5xl">
                    {isSearching ? (
                        <div className="space-y-3">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="border-border bg-card flex items-center gap-3.5 rounded-2xl border p-4"
                                >
                                    <Skeleton className="size-11 shrink-0 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-3 w-1/3" />
                                    </div>
                                    <Skeleton className="size-9 shrink-0 rounded-full" />
                                </div>
                            ))}
                        </div>
                    ) : years.length > 0 ? (
                        <div className="space-y-8">
                            {years.map((year) => {
                                const isCollapsed = Boolean(collapsedYears[year]);
                                return (
                                    <div key={year}>
                                        <button
                                            type="button"
                                            aria-expanded={!isCollapsed}
                                            onClick={() => toggleYear(year)}
                                            className="border-border hover:border-primary/40 flex w-full cursor-pointer items-center gap-3 border-b pb-3 text-left transition-colors"
                                        >
                                            <span className="bg-gold inline-block h-2 w-2 rotate-45" />
                                            <h2 className="font-heading text-foreground text-xl font-bold">
                                                Tahun {year}
                                            </h2>
                                            <span className="bg-secondary text-secondary-foreground rounded-full px-3 py-0.5 text-xs font-semibold">
                                                {filteredRecordings[year].length} audio
                                            </span>
                                            <ChevronDown
                                                className={`text-muted-foreground ml-auto size-5 transition-transform duration-200 ${
                                                    isCollapsed ? '-rotate-90' : ''
                                                }`}
                                            />
                                        </button>

                                        <div className="kis-collapse" data-open={!isCollapsed}>
                                            <div className="kis-collapse-inner">
                                                <div className="mt-4 space-y-2.5 pb-1">
                                                    {filteredRecordings[year].map((rec) => {
                                                        const playing = isCurrentlyPlaying(rec);
                                                        const parsed = parseRecordingTitle(rec.title);
                                                        const displaySpeaker =
                                                            (rec.speaker ?? '').trim() ||
                                                            parsed.speaker ||
                                                            extractSpeaker(rec.title);
                                                        const metaBadges = [
                                                            rec.kitab,
                                                            rec.location,
                                                        ].filter(Boolean);

                                                        return (
                                                            <div
                                                                key={rec.id}
                                                                className={`group flex flex-col gap-3 rounded-2xl border p-4 transition-all duration-150 sm:flex-row sm:items-center ${
                                                                    playing
                                                                        ? 'border-gold bg-card ring-gold/25 ring-1'
                                                                        : 'border-border bg-card hover:border-primary/45 hover:shadow-sm'
                                                                }`}
                                                            >
                                                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                                                    <button
                                                                        type="button"
                                                                        aria-label={
                                                                            playing
                                                                                ? `Sedang memutar ${parsed.headline}`
                                                                                : `Putar ${parsed.headline}`
                                                                        }
                                                                        onClick={() => handlePlay(rec)}
                                                                        className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
                                                                            playing
                                                                                ? 'bg-gold text-gold-foreground'
                                                                                : 'bg-brand-deep text-brand-deep-foreground hover:bg-primary'
                                                                        }`}
                                                                    >
                                                                        {playing ? (
                                                                            <EqualizerBars
                                                                                playing
                                                                                className="h-3.5"
                                                                            />
                                                                        ) : (
                                                                            <Play className="ml-0.5 size-4 fill-current" />
                                                                        )}
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handlePlay(rec)}
                                                                        className="min-w-0 flex-1 cursor-pointer text-left"
                                                                    >
                                                                        <h3
                                                                            className={`font-heading line-clamp-2 text-sm font-bold transition-colors sm:text-base ${
                                                                                playing
                                                                                    ? 'text-gold-strong'
                                                                                    : 'text-foreground group-hover:text-primary'
                                                                            }`}
                                                                        >
                                                                            {parsed.headline}
                                                                        </h3>
                                                                        {displaySpeaker && (
                                                                            <p className="text-primary mt-0.5 truncate text-xs font-medium">
                                                                                {displaySpeaker}
                                                                            </p>
                                                                        )}
                                                                        {metaBadges.length > 0 && (
                                                                            <p className="text-muted-foreground mt-0.5 truncate text-[11px]">
                                                                                {metaBadges.join(' · ')}
                                                                            </p>
                                                                        )}
                                                                        <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                                                            <span>
                                                                                {
                                                                                    rec.created_at_formatted
                                                                                }
                                                                            </span>
                                                                            {formatDuration(rec.duration) && (
                                                                                <>
                                                                                    <span>•</span>
                                                                                    <span>
                                                                                        {formatDuration(rec.duration)}
                                                                                    </span>
                                                                                </>
                                                                            )}
                                                                            {rec.file_size ? (
                                                                                <>
                                                                                    <span>•</span>
                                                                                    <span>
                                                                                        {formatFileSize(
                                                                                            rec.file_size,
                                                                                        )}
                                                                                    </span>
                                                                                </>
                                                                            ) : null}
                                                                            {(rec.play_count ?? 0) > 0 && (
                                                                                <>
                                                                                    <span>•</span>
                                                                                    <span>
                                                                                        {rec.play_count}× diputar
                                                                                    </span>
                                                                                </>
                                                                            )}
                                                                        </p>
                                                                    </button>
                                                                </div>

                                                                <div className="flex items-center justify-between gap-2.5 pl-14 sm:justify-end sm:pl-0">
                                                                    {rec.channel && (
                                                                        <span className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-[11px] font-semibold">
                                                                            {rec.channel.name}
                                                                        </span>
                                                                    )}
                                                                    <a
                                                                        href={`/storage/${rec.file_path}?v=${rec.updated_at ? new Date(rec.updated_at).getTime() : Date.now()}`}
                                                                        download={`${rec.title}.mp3`}
                                                                        aria-label={`Unduh ${parsed.headline}`}
                                                                        className="border-border bg-background text-muted-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors"
                                                                    >
                                                                        <Download className="size-4" />
                                                                    </a>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="border-border bg-card rounded-2xl border border-dashed py-16 text-center">
                            <span className="bg-secondary text-gold-strong mx-auto flex size-14 items-center justify-center rounded-full">
                                <Mic className="size-6" />
                            </span>
                            <h3 className="font-heading text-foreground mt-4 text-lg font-bold">
                                Belum ada rekaman
                            </h3>
                            <p className="text-muted-foreground mx-auto mt-1.5 max-w-sm text-sm">
                                {hasAnyFilter
                                    ? 'Tidak ditemukan audio dengan filter tersebut. Coba ubah kata kunci atau filter.'
                                    : 'Koleksi audio kajian akan muncul di sini setelah rekaman diunggah.'}
                            </p>
                            {hasAnyFilter && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 mt-5 cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-colors"
                                >
                                    Reset Filter
                                </button>
                            )}
                        </div>
                    )}
                </Container>
            </section>
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout children={page} breadcrumbs={breadcrumbs} />;
