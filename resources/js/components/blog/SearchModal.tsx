import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { parseRecordingTitle } from '@/lib/format';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import { BookOpen, Loader2, Mic, Radio, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface SearchResult {
    title: string;
    slug: string;
    imageSrc: string | null;
    category: string | null;
    created_at: string;
}

export const SearchModal = ({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
}) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [activeIdx, setActiveIdx] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 80);
        } else {
            setQuery('');
            setResults([]);
            setActiveIdx(-1);
        }
    }, [open]);

    const fetchResults = useCallback((q: string) => {
        if (q.length < 2) {
            setResults([]);
            setActiveIdx(-1);
            return;
        }

        setIsLoading(true);
        axios
            .get('/api/search', { params: { q } })
            .then((res: { data: SearchResult[] }) => {
                setResults(res.data);
                setActiveIdx(-1);
            })
            .catch(() => {
                setResults([]);
                setActiveIdx(-1);
            })
            .finally(() => setIsLoading(false));
    }, []);

    const handleChange = (value: string) => {
        setQuery(value);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => fetchResults(value), 280);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (activeIdx >= 0 && results[activeIdx]) {
            const target = results[activeIdx];
            onOpenChange(false);
            router.visit(`/${target.slug}`);
            return;
        }
        if (query.trim()) {
            onOpenChange(false);
            router.get('/belajar-islam', { search: query.trim() });
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (results.length === 0) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((prev) => (prev + 1) % results.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="border-border bg-card top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:top-[50%] sm:max-w-xl sm:-translate-y-1/2 [&>button]:hidden">
                <DialogTitle className="sr-only">Pencarian Kajian Islam Sangatta</DialogTitle>

                <form
                    onSubmit={handleSubmit}
                    className="border-border flex items-center gap-2 border-b px-4"
                >
                    <Search className="text-primary size-5 shrink-0" />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(e) => handleChange(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Cari kajian, artikel, audio..."
                        className="text-foreground placeholder:text-muted-foreground flex-1 border-0 bg-transparent py-4 text-sm outline-none focus-visible:outline-none sm:text-base"
                    />
                    {query ? (
                        <button
                            type="button"
                            aria-label="Hapus kata kunci"
                            onClick={() => {
                                setQuery('');
                                setResults([]);
                                setActiveIdx(-1);
                                inputRef.current?.focus();
                            }}
                            className="text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-md"
                        >
                            <X className="size-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            aria-label="Tutup pencarian"
                            onClick={() => onOpenChange(false)}
                            className="text-muted-foreground hover:bg-secondary border-border cursor-pointer rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                        >
                            Esc
                        </button>
                    )}
                </form>

                <div className="custom-scrollbar max-h-[60dvh] overflow-y-auto">
                    {isLoading && (
                        <div className="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm">
                            <Loader2 className="text-primary size-4 animate-spin" />
                            <span>Mencari...</span>
                        </div>
                    )}

                    {!isLoading && query.length >= 2 && results.length === 0 && (
                        <div className="px-4 py-8 text-center">
                            <p className="text-foreground text-sm font-medium">
                                Tidak ada hasil untuk &ldquo;{query}&rdquo;
                            </p>
                            <p className="text-muted-foreground mt-1 text-xs">
                                Coba gunakan kata kunci yang lebih singkat atau tekan Enter untuk
                                pencarian lengkap.
                            </p>
                        </div>
                    )}

                    {!isLoading && results.length > 0 && (
                        <div className="py-2" role="listbox">
                            <p className="text-gold-strong px-4 pb-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase">
                                Hasil Pencarian
                            </p>
                            {results.map((item, idx) => {
                                const isAudio = item.category === 'Audio Kajian';
                                const parsed = isAudio ? parseRecordingTitle(item.title) : null;
                                const displayTitle = parsed ? parsed.headline : item.title;
                                const isSelected = idx === activeIdx;

                                return (
                                    <Link
                                        key={`${item.slug}-${idx}`}
                                        href={`/${item.slug}`}
                                        role="option"
                                        aria-selected={isSelected}
                                        onMouseEnter={() => setActiveIdx(idx)}
                                        onClick={() => onOpenChange(false)}
                                        className={`flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 ${
                                            isSelected ? 'bg-secondary' : 'hover:bg-secondary/70'
                                        }`}
                                    >
                                        {isAudio ? (
                                            <div className="bg-brand-deep text-gold flex h-11 w-16 shrink-0 items-center justify-center rounded-md">
                                                <Mic className="size-4" />
                                            </div>
                                        ) : item.imageSrc ? (
                                            <img
                                                src={item.imageSrc}
                                                alt={displayTitle}
                                                loading="lazy"
                                                decoding="async"
                                                className="h-11 w-16 shrink-0 rounded-md object-cover"
                                            />
                                        ) : (
                                            <div className="bg-secondary text-primary flex h-11 w-16 shrink-0 items-center justify-center rounded-md">
                                                <Search className="size-4" />
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="font-heading text-foreground truncate text-sm font-semibold">
                                                {displayTitle}
                                            </p>
                                            <p className="text-muted-foreground mt-0.5 truncate text-xs">
                                                {item.category && (
                                                    <span className="text-gold-strong font-medium">
                                                        {item.category} ·{' '}
                                                    </span>
                                                )}
                                                {parsed?.speaker
                                                    ? `${parsed.speaker} · `
                                                    : ''}
                                                {item.created_at}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    {/* Quick Access */}
                    <div className="border-border bg-secondary/40 border-t px-4 py-3.5">
                        <div className="mb-2.5 flex items-center justify-between">
                            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.18em] uppercase">
                                Akses Cepat
                            </p>
                            <p className="text-muted-foreground hidden text-[10px] sm:block">
                                ↑↓ pilih · Enter buka
                            </p>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <Link
                                href="/radio-online"
                                onClick={() => onOpenChange(false)}
                                className="border-border bg-card hover:border-gold flex items-center gap-2.5 rounded-md border px-3 py-2.5 transition-colors duration-150"
                            >
                                <span className="bg-brand-deep text-gold flex size-8 shrink-0 items-center justify-center rounded-md">
                                    <Radio className="size-4" />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-foreground text-sm font-semibold">Radio</p>
                                    <p className="text-muted-foreground text-[11px]">Live stream</p>
                                </div>
                            </Link>
                            <Link
                                href="/audio"
                                onClick={() => onOpenChange(false)}
                                className="border-border bg-card hover:border-gold flex items-center gap-2.5 rounded-md border px-3 py-2.5 transition-colors duration-150"
                            >
                                <span className="bg-brand-deep text-gold flex size-8 shrink-0 items-center justify-center rounded-md">
                                    <Mic className="size-4" />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-foreground text-sm font-semibold">Audio</p>
                                    <p className="text-muted-foreground text-[11px]">Rekaman</p>
                                </div>
                            </Link>
                            <Link
                                href="/al-quran"
                                onClick={() => onOpenChange(false)}
                                className="border-border bg-card hover:border-gold flex items-center gap-2.5 rounded-md border px-3 py-2.5 transition-colors duration-150"
                            >
                                <span className="bg-brand-deep text-gold flex size-8 shrink-0 items-center justify-center rounded-md">
                                    <BookOpen className="size-4" />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-foreground text-sm font-semibold">Al-Quran</p>
                                    <p className="text-muted-foreground text-[11px]">Digital</p>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
