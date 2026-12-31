// @ts-ignore
import { Head, router } from '@inertiajs/react';
import BlogLayout from '@/layouts/BlogLayout';
import { Container } from '@/components/Container';
import useRadio from '@/hooks/useRadio';
import { Play, Pause, Search, ChevronDown, ChevronUp, Mic } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { BreadcrumbItem } from '@/types';

import { RadioPlay } from '@/components/blog/RadioPlay';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Beranda', href: '/' },
    { title: 'Audio Kajian', href: '' },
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
    const [collapsedYears, setCollapsedYears] = useState<Record<string, boolean>>({});
    const isFirstRender = useRef(true);

    const years = Object.keys(recordings).sort((a, b) => Number(b) - Number(a));
    const totalRecordings = years.reduce((sum, year) => sum + recordings[year].length, 0);

    // Build flat playlist from all years (sorted newest first)
    const allRecordings = years.flatMap((year) => recordings[year]);

    const buildPlaylist = () => {
        return allRecordings.map((rec) => ({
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
    };

    // Auto-search with debounce
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        const timeout = setTimeout(() => {
            router.get('/audio', { search: searchQuery || undefined }, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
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

    const isCurrentlyPlaying = (rec: Recording) => {
        return channel?.id === rec.id && channel?.type === 'recording';
    };

    return (
        <>
            <Head title="Audio Kajian - Kajian Islam Sangatta">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link
                    href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600"
                    rel="stylesheet"
                />
                <meta name="author" content="Kajian Islam Sangatta"></meta>
                <meta name="robots" content="index, follow"></meta>
                <meta name="description" content="Dengarkan koleksi audio kajian Islam ilmiah dari para Asatidz. Tersedia rekaman kajian rutin dan dauroh dari Kajian Islam Sangatta." />
            </Head>

            <Container className="max-w-4xl">
                <div className="py-8 lg:py-12">
                    {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center rounded-lg bg-secondary mb-4">
                                <Mic className="w-8 h-8 text-primary" />
                            </div>
                            
                            <h1 className="font-heading text-2xl lg:text-3xl font-bold text-foreground mb-2">
                                Audio Kajian
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {totalRecordings} rekaman audio kajian tersedia
                            </p>
                        </div>

                    {/* Search Bar */}
                        <div className="relative mb-8 max-w-md mx-auto">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Cari judul audio kajian..."
                                className="w-full pl-10 pr-4 py-3 rounded-lg border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground font-semibold cursor-pointer"
                                >
                                    Reset
                                </button>
                            )}
                        </div>

                    {/* Modern List Layout */}
                    {years.length > 0 ? (
                        <div className="space-y-8 mt-4">
                            {years.map((year, yearIdx) => (
                                <div key={year} className="relative">
                                        <div className="flex items-center gap-4 mb-4">
                                            <h2 className="font-heading text-xl font-bold text-foreground">
                                                Tahun {year}
                                            </h2>
                                            <div className="h-[1px] flex-1 bg-border"></div>
                                            <span className="text-xs font-semibold text-muted-foreground bg-secondary px-3 py-1 rounded-sm">
                                                {recordings[year].length} audio
                                            </span>
                                        </div>

                                        <div className="grid gap-3">
                                            {recordings[year].map((rec, idx) => {
                                                const playing = isCurrentlyPlaying(rec);
                                                return (
                                                    <div
                                                        key={rec.id}
                                                        className={`group flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-lg transition-colors duration-150 border ${playing
                                                            ? 'bg-primary/5 border-primary/30'
                                                            : 'bg-card border-border hover:shadow-sm'
                                                            }`}
                                                    >
                                                        {/* Avatar / Play Button */}
                                                        <div className="flex items-center gap-4 w-full sm:w-auto flex-1 min-w-0">
                                                            <button
                                                                onClick={() => handlePlay(rec)}
                                                                className={`h-12 w-12 flex-shrink-0 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer ${playing
                                                                    ? 'bg-primary text-primary-foreground animate-pulse ring-4 ring-primary/20'
                                                                    : 'bg-secondary text-primary hover:bg-primary hover:text-primary-foreground'
                                                                    }`}
                                                            >
                                                                {playing ? (
                                                                    <Pause size={18} fill="currentColor" />
                                                                ) : (
                                                                    <Play size={18} fill="currentColor" className="ml-1" />
                                                                )}
                                                            </button>

                                                            {/* Info */}
                                                            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handlePlay(rec)}>
                                                                <h4
                                                                    className={`text-base font-bold line-clamp-1 transition-colors ${playing
                                                                        ? 'text-primary'
                                                                        : 'text-foreground group-hover:text-primary'
                                                                        }`}
                                                                    title={rec.title}
                                                                >
                                                                    {rec.title}
                                                                </h4>
                                                                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                                                                    <span>{rec.created_at_formatted}</span>
                                                                    {rec.file_size ? (
                                                                        <>
                                                                            <span className="w-1 h-1 rounded-full bg-border"></span>
                                                                            <span>{formatFileSize(rec.file_size)}</span>
                                                                        </>
                                                                    ) : null}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {/* Actions & Badge */}
                                                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-16 sm:pl-0">
                                                            {rec.channel && (
                                                                <span className="text-xs font-medium bg-secondary text-secondary-foreground px-3 py-1 rounded-sm border border-border">
                                                                    {rec.channel.name}
                                                                </span>
                                                            )}
                                                            <a
                                                                href={`/storage/${rec.file_path}?v=${rec.updated_at ? new Date(rec.updated_at).getTime() : new Date().getTime()}`}
                                                                download={`${rec.title}.mp3`}
                                                                className="h-10 w-10 flex items-center justify-center rounded-full bg-secondary text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors duration-150 cursor-pointer"
                                                                title="Download Audio"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                                                            </a>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 bg-card rounded-lg border border-dashed border-border">
                            <Mic className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                            <h3 className="font-heading text-lg font-bold text-foreground mb-2">Belum ada rekaman</h3>
                            <p className="text-sm text-muted-foreground">
                                {searchQuery ? 'Tidak ditemukan audio dengan kata kunci tersebut. Coba gunakan kata kunci lain.' : 'Koleksi audio kajian akan muncul di sini setelah ada rekaman yang diunggah.'}
                            </p>
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-md font-medium transition cursor-pointer"
                                >
                                    Reset Pencarian
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </Container>

            {/* Sticky Player injected here */}
            <div className="fixed bottom-0 left-0 w-full z-50">
                <RadioPlay />
            </div>
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout children={page} breadcrumbs={breadcrumbs} />;

