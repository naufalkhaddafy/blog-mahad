import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    Code2,
    Copy,
    ExternalLink,
    History,
    ListTree,
    PlusCircle,
    RefreshCw,
    Search,
    ShieldCheck,
    Tag,
    Trash2,
    Wrench,
    X,
} from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';

interface ChangelogItem {
    text: string;
    details: string[];
}

interface ChangelogSection {
    title: string;
    items: ChangelogItem[];
}

interface ChangelogRelease {
    version: string;
    date: string | null;
    meta: string | null;
    compareUrl: string | null;
    sections: ChangelogSection[];
}

interface ChangelogProps {
    releases: ChangelogRelease[];
    rawMarkdown: string;
    appVersion: string;
    updatedAt: string | null;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
    {
        title: 'Changelog',
        href: '/changelog',
    },
];

const getSectionMeta = (title: string) => {
    const key = title.toLowerCase();
    if (key.includes('add')) {
        return {
            icon: PlusCircle,
            badge: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            dot: 'bg-emerald-500',
        };
    }
    if (key.includes('change')) {
        return {
            icon: RefreshCw,
            badge: 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400',
            dot: 'bg-blue-500',
        };
    }
    if (key.includes('fix')) {
        return {
            icon: Wrench,
            badge: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
            dot: 'bg-amber-500',
        };
    }
    if (key.includes('security')) {
        return {
            icon: ShieldCheck,
            badge: 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400',
            dot: 'bg-violet-500',
        };
    }
    if (key.includes('remove') || key.includes('deprecat')) {
        return {
            icon: Trash2,
            badge: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400',
            dot: 'bg-rose-500',
        };
    }
    return {
        icon: Tag,
        badge: 'border-border bg-muted text-foreground',
        dot: 'bg-muted-foreground',
    };
};

/** Safely render inline **bold**, `code`, *italic*, and [text](url) without dangerouslySetInnerHTML. */
function renderInline(text: string): ReactNode[] {
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|\*[^*]+\*)/g;
    const parts = text.split(pattern);

    return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return (
                <strong key={idx} className="font-semibold text-foreground">
                    {renderInline(part.slice(2, -2))}
                </strong>
            );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
            return (
                <code
                    key={idx}
                    className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground"
                >
                    {part.slice(1, -1)}
                </code>
            );
        }
        const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
        if (linkMatch) {
            return (
                <a
                    key={idx}
                    href={linkMatch[2]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
                >
                    {linkMatch[1]}
                </a>
            );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <em key={idx} className="italic">
                    {part.slice(1, -1)}
                </em>
            );
        }
        return <span key={idx}>{part}</span>;
    });
}

const formatDisplayDate = (value: string | null) => {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};

export default function Changelog({ releases, rawMarkdown, appVersion, updatedAt }: ChangelogProps) {
    const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState<string>('all');
    const [copied, setCopied] = useState(false);

    // Expand the first 2 releases by default for clean scannability
    const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
        const init: Record<string, boolean> = {};
        releases.slice(0, 2).forEach((r) => {
            init[r.version] = true;
        });
        return init;
    });

    const categories = useMemo(() => {
        const set = new Set<string>();
        releases.forEach((r) => r.sections.forEach((s) => set.add(s.title)));
        return Array.from(set);
    }, [releases]);

    const totalChanges = useMemo(
        () => releases.reduce((sum, r) => sum + r.sections.reduce((s, sec) => s + sec.items.length, 0), 0),
        [releases],
    );

    const filteredReleases = useMemo(() => {
        const q = search.trim().toLowerCase();

        return releases
            .map((release) => {
                const versionMatches =
                    q !== '' &&
                    (release.version.toLowerCase().includes(q) ||
                        (release.date ?? '').toLowerCase().includes(q) ||
                        (release.meta ?? '').toLowerCase().includes(q));

                const sections = release.sections
                    .filter((sec) => category === 'all' || sec.title.toLowerCase() === category.toLowerCase())
                    .map((sec) => {
                        if (!q || versionMatches) return sec;
                        const items = sec.items.filter(
                            (item) =>
                                item.text.toLowerCase().includes(q) ||
                                item.details.some((d) => d.toLowerCase().includes(q)),
                        );
                        return { ...sec, items };
                    })
                    .filter((sec) => sec.items.length > 0);

                return { ...release, sections };
            })
            .filter((release) => release.sections.length > 0);
    }, [releases, search, category]);

    const isFiltering = search.trim() !== '' || category !== 'all';

    const toggleRelease = (version: string) => {
        setExpanded((prev) => ({ ...prev, [version]: !prev[version] }));
    };

    const setAllExpanded = (value: boolean) => {
        const next: Record<string, boolean> = {};
        releases.forEach((r) => {
            next[r.version] = value;
        });
        setExpanded(next);
    };

    const handleCopyRaw = async () => {
        try {
            await navigator.clipboard.writeText(rawMarkdown);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard may be unavailable in insecure contexts
        }
    };

    const normalizedActive = appVersion?.trim().toLowerCase();

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Changelog & Riwayat Versi" />

            <div className="flex min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Changelog</h1>
                            {appVersion && (
                                <Badge variant="outline" className="gap-1.5 font-mono text-xs font-semibold">
                                    <Tag className="size-3 text-primary" />
                                    {appVersion}
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Riwayat rilis, fitur baru, peningkatan, dan perbaikan sistem Kajian Islam Sangatta.
                        </p>
                    </div>

                    <div className="inline-flex w-fit shrink-0 items-center rounded-lg bg-muted p-0.5">
                        <button
                            type="button"
                            onClick={() => setViewMode('formatted')}
                            className={cn(
                                'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                                viewMode === 'formatted' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <ListTree className="size-3.5" /> Terstruktur
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('raw')}
                            className={cn(
                                'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                                viewMode === 'raw' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <Code2 className="size-3.5" /> Raw Markdown
                        </button>
                    </div>
                </div>

                {/* Summary strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <Card className="gap-1 py-3.5">
                        <CardContent className="px-4">
                            <p className="text-xs text-muted-foreground">Total Rilis</p>
                            <p className="text-2xl font-bold tabular-nums">{releases.length}</p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3.5">
                        <CardContent className="px-4">
                            <p className="text-xs text-muted-foreground">Total Catatan</p>
                            <p className="text-2xl font-bold tabular-nums">{totalChanges}</p>
                        </CardContent>
                    </Card>
                    <Card className="col-span-2 gap-1 py-3.5 sm:col-span-1">
                        <CardContent className="px-4">
                            <p className="text-xs text-muted-foreground">Terakhir Diperbarui</p>
                            <p className="truncate text-sm font-semibold sm:text-base">
                                {updatedAt
                                    ? new Date(updatedAt).toLocaleDateString('id-ID', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                      })
                                    : '-'}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {viewMode === 'raw' ? (
                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b bg-slate-900 py-3 text-white">
                            <div className="flex min-w-0 items-center gap-2">
                                <Code2 className="size-4 shrink-0 text-emerald-400" />
                                <span className="truncate font-mono text-xs font-medium sm:text-sm">CHANGELOG.md</span>
                            </div>
                            <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={handleCopyRaw}
                                className="h-8 shrink-0 gap-1.5 text-xs"
                            >
                                {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                                {copied ? 'Disalin' : 'Salin'}
                            </Button>
                        </CardHeader>
                        <CardContent className="p-0">
                            <pre className="max-h-[70vh] overflow-auto bg-[#0D1117] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[#E6EDF3]">
                                {rawMarkdown || 'File CHANGELOG.md tidak ditemukan.'}
                            </pre>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* Search + Category filter toolbar */}
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setCategory('all')}
                                    className={cn(
                                        'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                                        category === 'all'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    Semua
                                </button>
                                {categories.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setCategory(cat)}
                                        className={cn(
                                            'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                                            category === cat
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'border-border bg-card text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari versi atau perubahan..."
                                        className="h-9 pl-8 pr-8 text-xs sm:text-sm"
                                    />
                                    {search && (
                                        <button
                                            type="button"
                                            onClick={() => setSearch('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            aria-label="Hapus pencarian"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    )}
                                </div>

                                <div className="flex shrink-0 items-center gap-1">
                                    <Button variant="outline" size="sm" className="h-9 text-xs" onClick={() => setAllExpanded(true)}>
                                        Buka Semua
                                    </Button>
                                    <Button variant="outline" size="sm" className="h-9 text-xs" onClick={() => setAllExpanded(false)}>
                                        Tutup
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Timeline list */}
                        {filteredReleases.length === 0 ? (
                            <Card className="border-dashed">
                                <CardContent className="flex flex-col items-center justify-center gap-2 py-14 text-center">
                                    <History className="size-8 text-muted-foreground/40" />
                                    <p className="text-sm font-medium">Tidak ada catatan rilis yang cocok</p>
                                    <p className="text-xs text-muted-foreground">Coba ubah kata kunci pencarian atau pilih kategori lain.</p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="relative space-y-4 sm:pl-6">
                                <div className="absolute bottom-3 left-2 top-3 hidden w-px bg-border sm:block" aria-hidden="true" />

                                {filteredReleases.map((release) => {
                                    const isCurrent = release.version.toLowerCase() === normalizedActive;
                                    const isOpen = isFiltering || Boolean(expanded[release.version]);
                                    const itemCount = release.sections.reduce((sum, s) => sum + s.items.length, 0);

                                    return (
                                        <div key={release.version} className="relative min-w-0">
                                            <span
                                                className={cn(
                                                    'absolute -left-[21px] top-6 hidden size-2.5 rounded-full ring-4 ring-background sm:block',
                                                    isCurrent ? 'bg-primary' : 'bg-muted-foreground/40',
                                                )}
                                                aria-hidden="true"
                                            />

                                            <Card
                                                className={cn(
                                                    'min-w-0 overflow-hidden transition-colors',
                                                    isCurrent && 'border-primary/50 ring-1 ring-primary/15',
                                                )}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => toggleRelease(release.version)}
                                                    className="flex w-full cursor-pointer flex-col gap-2 px-4 py-4 text-left transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                                                >
                                                    <div className="min-w-0 space-y-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="font-mono text-base font-bold sm:text-lg">{release.version}</span>
                                                            {isCurrent && (
                                                                <Badge className="bg-primary text-primary-foreground text-[10px]">
                                                                    Versi Aktif
                                                                </Badge>
                                                            )}
                                                            {release.date && (
                                                                <span className="text-xs text-muted-foreground">
                                                                    {formatDisplayDate(release.date)}
                                                                </span>
                                                            )}
                                                            <span className="text-xs text-muted-foreground/80">• {itemCount} perubahan</span>
                                                        </div>
                                                        {release.meta && (
                                                            <p className="break-words text-xs text-muted-foreground">{renderInline(release.meta)}</p>
                                                        )}
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-2">
                                                        {release.compareUrl && (
                                                            <a
                                                                href={release.compareUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                                                            >
                                                                Compare
                                                                <ExternalLink className="size-3" />
                                                            </a>
                                                        )}
                                                        <ChevronDown
                                                            className={cn(
                                                                'size-4 text-muted-foreground transition-transform duration-200',
                                                                isOpen && 'rotate-180',
                                                            )}
                                                        />
                                                    </div>
                                                </button>

                                                {isOpen && (
                                                    <CardContent className="space-y-5 border-t border-border/60 px-4 py-4 sm:px-5 sm:py-5">
                                                        {release.sections.map((section) => {
                                                            const meta = getSectionMeta(section.title);
                                                            const SectionIcon = meta.icon;

                                                            return (
                                                                <div key={section.title} className="space-y-2.5">
                                                                    <div className="flex items-center gap-2">
                                                                        <span
                                                                            className={cn(
                                                                                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
                                                                                meta.badge,
                                                                            )}
                                                                        >
                                                                            <SectionIcon className="size-3" />
                                                                            {section.title}
                                                                        </span>
                                                                        <span className="text-xs tabular-nums text-muted-foreground">
                                                                            {section.items.length}
                                                                        </span>
                                                                    </div>

                                                                    <ul className="space-y-2 pl-1">
                                                                        {section.items.map((item, idx) => (
                                                                            <li key={idx} className="min-w-0 space-y-1.5 text-sm leading-relaxed">
                                                                                <div className="flex items-start gap-2.5">
                                                                                    <span
                                                                                        className={cn(
                                                                                            'mt-2 size-1.5 shrink-0 rounded-full',
                                                                                            meta.dot,
                                                                                        )}
                                                                                        aria-hidden="true"
                                                                                    />
                                                                                    <div className="min-w-0 break-words text-foreground/90">
                                                                                        {renderInline(item.text)}
                                                                                    </div>
                                                                                </div>
                                                                                {item.details.length > 0 && (
                                                                                    <ul className="space-y-1 border-l border-border/80 pl-4 ml-3 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                                                                                        {item.details.map((detail, dIdx) => (
                                                                                            <li key={dIdx} className="break-words">
                                                                                                {renderInline(detail)}
                                                                                            </li>
                                                                                        ))}
                                                                                    </ul>
                                                                                )}
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            );
                                                        })}
                                                    </CardContent>
                                                )}
                                            </Card>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>
        </AppLayout>
    );
}
