import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command';
import { router } from '@inertiajs/react';
import {
    Activity,
    Airplay,
    AudioLines,
    CalendarDays,
    DatabaseBackup,
    FolderTree,
    HeartPulse,
    History,
    LayoutGrid,
    Loader2,
    Newspaper,
    Radio,
    ScrollText,
    Search,
    Server,
    Settings,
    Tags,
    Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface SearchHit {
    id: number;
    title: string;
    subtitle: string;
    href: string;
}

interface SearchResults {
    posts: SearchHit[];
    recordings: SearchHit[];
    channels: SearchHit[];
    categories: SearchHit[];
    schedules: SearchHit[];
}

const emptyResults: SearchResults = {
    posts: [],
    recordings: [],
    channels: [],
    categories: [],
    schedules: [],
};

const quickPages = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { label: 'Postingan', href: '/posts', icon: Newspaper },
    { label: 'Tulis Artikel Baru', href: '/posts/create', icon: Newspaper },
    { label: 'Audio Rekaman', href: '/recordings', icon: AudioLines },
    { label: 'Live Stream Radio', href: '/radio/live-stream', icon: Radio },
    { label: 'Channel Radio', href: '/channels', icon: Radio },
    { label: 'Jadwal Kajian', href: '/schedules', icon: CalendarDays },
    { label: 'Banner', href: '/banner', icon: Airplay },
    { label: 'Kategori', href: '/category', icon: FolderTree },
    { label: 'Tag', href: '/tag', icon: Tags },
    { label: 'Visitor Stats', href: '/visitors', icon: Activity },
    { label: 'System Logs', href: '/log', icon: Server },
    { label: 'Status Layanan & Cache', href: '/system-health', icon: HeartPulse },
    { label: 'Activity Log', href: '/activity-logs', icon: ScrollText },
    { label: 'Backup & Restore', href: '/backup', icon: DatabaseBackup },
    { label: 'Changelog', href: '/changelog', icon: History },
    { label: 'Pengaturan Situs', href: '/settings/site', icon: Settings },
    { label: 'Manajemen User', href: '/users', icon: Users },
];

export function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<SearchResults>(emptyResults);

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        document.addEventListener('keydown', down);
        return () => document.removeEventListener('keydown', down);
    }, []);

    useEffect(() => {
        if (!open) {
            setQuery('');
            setResults(emptyResults);
            return;
        }
    }, [open]);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults(emptyResults);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/admin/search?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) {
                    const data = (await res.json()) as SearchResults;
                    setResults(data);
                }
            } catch {
                // Ignore abort/network errors
            } finally {
                setLoading(false);
            }
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const go = (href: string) => {
        setOpen(false);
        router.visit(href);
    };

    const hasRemoteHits =
        results.posts.length > 0 ||
        results.recordings.length > 0 ||
        results.channels.length > 0 ||
        results.categories.length > 0 ||
        results.schedules.length > 0;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-md border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:h-9 sm:w-52 sm:justify-between"
                aria-label="Pencarian cepat"
            >
                <span className="flex items-center gap-1.5">
                    <Search className="size-3.5" />
                    <span className="hidden sm:inline">Cari menu / konten...</span>
                </span>
                <kbd className="hidden rounded border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline">
                    Ctrl+K
                </kbd>
            </button>

            <CommandDialog open={open} onOpenChange={setOpen}>
                <CommandInput
                    value={query}
                    onValueChange={setQuery}
                    placeholder="Ketik nama menu, artikel, rekaman, atau jadwal..."
                />
                <CommandList>
                    {loading && (
                        <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                            <Loader2 className="size-3.5 animate-spin" /> Mencari...
                        </div>
                    )}

                    <CommandEmpty>{loading ? 'Mencari data...' : 'Tidak ada hasil ditemukan.'}</CommandEmpty>

                    {hasRemoteHits && (
                        <>
                            {results.posts.length > 0 && (
                                <CommandGroup heading="Artikel / Postingan">
                                    {results.posts.map((item) => (
                                        <CommandItem
                                            key={`post-${item.id}`}
                                            value={`post ${item.title} ${item.subtitle}`}
                                            onSelect={() => go(item.href)}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <Newspaper className="size-4 shrink-0 text-muted-foreground" />
                                                <span className="truncate">{item.title}</span>
                                            </span>
                                            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                {item.subtitle}
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}

                            {results.recordings.length > 0 && (
                                <CommandGroup heading="Audio Rekaman">
                                    {results.recordings.map((item) => (
                                        <CommandItem
                                            key={`rec-${item.id}`}
                                            value={`recording ${item.title} ${item.subtitle}`}
                                            onSelect={() => go(item.href)}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <AudioLines className="size-4 shrink-0 text-muted-foreground" />
                                                <span className="truncate">{item.title}</span>
                                            </span>
                                            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                {item.subtitle}
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}

                            {results.schedules.length > 0 && (
                                <CommandGroup heading="Jadwal Kajian">
                                    {results.schedules.map((item) => (
                                        <CommandItem
                                            key={`sch-${item.id}`}
                                            value={`schedule ${item.title} ${item.subtitle}`}
                                            onSelect={() => go(item.href)}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                                                <span className="truncate">{item.title}</span>
                                            </span>
                                            <span className="shrink-0 text-[10px] text-muted-foreground">{item.subtitle}</span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}

                            {results.channels.length > 0 && (
                                <CommandGroup heading="Channel Radio">
                                    {results.channels.map((item) => (
                                        <CommandItem
                                            key={`ch-${item.id}`}
                                            value={`channel ${item.title}`}
                                            onSelect={() => go(item.href)}
                                            className="flex items-center justify-between gap-2"
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <Radio className="size-4 shrink-0 text-muted-foreground" />
                                                <span className="truncate">{item.title}</span>
                                            </span>
                                            <span className="shrink-0 text-[10px] text-muted-foreground">{item.subtitle}</span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}

                            {results.categories.length > 0 && (
                                <CommandGroup heading="Kategori">
                                    {results.categories.map((item) => (
                                        <CommandItem
                                            key={`cat-${item.id}`}
                                            value={`category ${item.title}`}
                                            onSelect={() => go(item.href)}
                                        >
                                            <FolderTree className="mr-2 size-4 text-muted-foreground" />
                                            <span>{item.title}</span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            )}

                            <CommandSeparator />
                        </>
                    )}

                    <CommandGroup heading="Navigasi Cepat">
                        {quickPages.map((page) => {
                            const Icon = page.icon;
                            return (
                                <CommandItem key={page.href} value={page.label} onSelect={() => go(page.href)}>
                                    <Icon className="mr-2 size-4 text-muted-foreground" />
                                    <span>{page.label}</span>
                                </CommandItem>
                            );
                        })}
                    </CommandGroup>
                </CommandList>
            </CommandDialog>
        </>
    );
}
