import { EqualizerBars } from '@/components/blog/EqualizerBars';
import { Container } from '@/components/Container';
import { Skeleton } from '@/components/ui/skeleton';
import useRadio from '@/hooks/useRadio';
import { extractSpeaker, parseRecordingTitle } from '@/lib/format';
import BlogLayout from '@/layouts/BlogLayout';
import { BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { ChevronDown, Download, Mic, Play, Search, UserRound, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Beranda', href: '/' },
    { title: 'Audio Kajian', href: '/audio' },
];

interface Recording {
    id: number;
    title: string;
    file_path: string;
    file_size: number;
    created_at: string;
    updated_at?: string;
    created_at_formatted: string;
    year: string;
    channel: { name: string } | null;
}

interface IndexProps {
    recordings: Record<string, Recording[]>;
    search: string;
}

function formatFileSize(bytes: number): string {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

const Index = ({ recordings, search }: IndexProps) => {
    const { setPlaylist, channel } = useRadio();
    const [searchQuery, setSearchQuery] = useState(search || '');
    const [selectedSpeaker, setSelectedSpeaker] = useState<string>('all');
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

    const speakerMap = useMemo(() => {
        const counts = new Map<string, number>();
        rawAllRecordings.forEach((rec) => {
            const speaker = extractSpeaker(rec.title);
            if (speaker) {
                counts.set(speaker, (counts.get(speaker) || 0) + 1);
            }
        });
        return Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id'))
            .map(([name, count]) => ({ name, count }));
    }, [rawAllRecordings]);

    const filteredRecordings = useMemo(() => {
        if (selectedSpeaker === 'all') return recordings;
        const next: Record<string, Recording[]> = {};
        rawYears.forEach((year) => {
            const items = recordings[year].filter(
                (rec) => extractSpeaker(rec.title) === selectedSpeaker,
            );
            if (items.length > 0) next[year] = items;
        });
        return next;
    }, [recordings, rawYears, selectedSpeaker]);

    const years = Object.keys(filteredRecordings).sort((a, b) => Number(b) - Number(a));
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

            {/* Clean Header + Search */}
            <section className="pt-8 pb-6 lg:pt-12">
                <Container className="max-w-5xl">
                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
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
                            <p className="text-muted-foreground mt-2 text-sm lg:text-base">
                                {totalRecordings} rekaman audio kajian ilmiah siap disimak dan
                                diunduh
                                {selectedSpeaker !== 'all' ? ` · ${selectedSpeaker}` : ''}.
                            </p>
                        </div>

                        <div className="relative w-full lg:w-80">
                            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari judul atau pemateri..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="border-border bg-card text-foreground placeholder:text-muted-foreground w-full rounded-full border py-2.5 pr-10 pl-11 text-sm focus:border-[var(--primary)] focus:outline-none"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    aria-label="Hapus pencarian"
                                    onClick={() => setSearchQuery('')}
                                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer p-1"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Auto-grouped Ustadz filter chips */}
                    {speakerMap.length > 0 && (
                        <div
                            role="group"
                            aria-label="Filter berdasarkan pemateri"
                            className="custom-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1.5"
                        >
                            <button
                                type="button"
                                onClick={() => setSelectedSpeaker('all')}
                                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                    selectedSpeaker === 'all'
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-foreground hover:border-primary/50 hover:text-primary'
                                }`}
                            >
                                <span>Semua Pemateri</span>
                                <span className="opacity-75">({rawAllRecordings.length})</span>
                            </button>
                            {speakerMap.map((sp) => {
                                const active = selectedSpeaker === sp.name;
                                return (
                                    <button
                                        key={sp.name}
                                        type="button"
                                        onClick={() =>
                                            setSelectedSpeaker(active ? 'all' : sp.name)
                                        }
                                        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                            active
                                                ? 'border-gold bg-gold text-gold-foreground'
                                                : 'border-border bg-card text-foreground hover:border-gold/60 hover:text-gold-strong'
                                        }`}
                                    >
                                        <UserRound className="size-3.5 shrink-0 opacity-80" />
                                        <span>{sp.name}</span>
                                        <span className="opacity-75">({sp.count})</span>
                                    </button>
                                );
                            })}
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
                                                        parsed.speaker ||
                                                        extractSpeaker(rec.title);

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
                                                                        <EqualizerBars playing className="h-3.5" />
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
                                                                    <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                                                        <span>
                                                                            {rec.created_at_formatted}
                                                                        </span>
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
                                {searchQuery || selectedSpeaker !== 'all'
                                    ? 'Tidak ditemukan audio dengan filter tersebut. Coba ubah kata kunci atau pemateri.'
                                    : 'Koleksi audio kajian akan muncul di sini setelah rekaman diunggah.'}
                            </p>
                            {(searchQuery || selectedSpeaker !== 'all') && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedSpeaker('all');
                                    }}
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
