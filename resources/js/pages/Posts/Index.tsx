import { DataTable } from '@/components/DataTable';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { format } from 'date-fns';
import { CirclePlus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type DateRange } from 'react-day-picker';
import { columns } from './Partials/Columns';
import PreviewModal from './Partials/PreviewModal';
import { PostProps } from './Partials/Type';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Postingan Blog',
        href: '/posts',
    },
];

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginatedPosts {
    data: PostProps[];
    links: PaginationLink[];
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
    from?: number | null;
    to?: number | null;
    meta?: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        per_page: number;
        total: number;
        links: PaginationLink[];
    };
}

interface CategoryOption {
    id: number;
    name: string;
}

interface Filters {
    search?: string;
    category?: string;
    status?: string;
    date_from?: string;
    date_to?: string;
    per_page?: string;
    trashed?: string;
}

interface IndexProps {
    posts: PaginatedPosts;
    categories?: CategoryOption[];
    trashedCount?: number;
    filters: Filters;
}

const STATUS_OPTIONS = [
    { value: 'publish', label: 'Published' },
    { value: 'pending', label: 'Pending' },
    { value: 'draft', label: 'Draft' },
    { value: 'archived', label: 'Archived' },
];

const PER_PAGE_OPTIONS = ['10', '25', '50', '100'];

export default function Index({ posts, categories = [], trashedCount = 0, filters = {} }: IndexProps) {
    const [previewPost, setPreviewPost] = useState<PostProps | null>(null);
    const [searchInput, setSearchInput] = useState(filters.search ?? '');
    const [selectedRows, setSelectedRows] = useState<PostProps[]>([]);
    const [resetSelectionKey, setResetSelectionKey] = useState(0);
    const isFirstSearch = useRef(true);
    const isTrashed = filters.trashed === '1' || filters.trashed === 'true';

    const isValidDate = (date: any): date is Date => date instanceof Date && !isNaN(date.getTime());

    const dateRange = useMemo<DateRange | undefined>(() => {
        if (!filters.date_from) return undefined;

        const fromArr = filters.date_from.split('-').map(Number);
        const from = new Date(fromArr[0], fromArr[1] - 1, fromArr[2]);

        let to: Date | undefined = undefined;
        if (filters.date_to) {
            const toArr = filters.date_to.split('-').map(Number);
            to = new Date(toArr[0], toArr[1] - 1, toArr[2]);
        }

        return isValidDate(from) ? { from, to } : undefined;
    }, [filters.date_from, filters.date_to]);

    const applyFilters = useCallback(
        (newFilters: Partial<Filters>) => {
            const merged = { ...filters, ...newFilters };
            const params: Record<string, string> = {};

            if (merged.search) params.search = merged.search;
            if (merged.category && merged.category !== 'all') params.category = String(merged.category);
            if (merged.status && merged.status !== 'all') params.status = merged.status;
            if (merged.date_from) params.date_from = merged.date_from;
            if (merged.date_to) params.date_to = merged.date_to;
            if (merged.per_page) params.per_page = String(merged.per_page);
            if (merged.trashed === '1' || merged.trashed === 'true') params.trashed = '1';

            setResetSelectionKey((k) => k + 1);
            router.get('/posts', params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters],
    );

    // Debounced search
    useEffect(() => {
        if (isFirstSearch.current) {
            isFirstSearch.current = false;
            return;
        }
        const timer = window.setTimeout(() => {
            const trimmed = searchInput.trim();
            if ((filters.search ?? '') !== trimmed) {
                applyFilters({ search: trimmed || undefined });
            }
        }, 350);
        return () => window.clearTimeout(timer);
    }, [searchInput, filters.search, applyFilters]);

    const handleTabChange = (trashMode: boolean) => {
        setSearchInput('');
        setResetSelectionKey((k) => k + 1);
        router.get(
            '/posts',
            trashMode ? { trashed: '1' } : {},
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleStatusChange = (value: string) => {
        applyFilters({ status: value === 'all' ? undefined : value });
    };

    const handleCategoryChange = (value: string) => {
        applyFilters({ category: value === 'all' ? undefined : value });
    };

    const handleDateChange = (range: DateRange | undefined) => {
        applyFilters({
            date_from: range?.from && isValidDate(range.from) ? format(range.from, 'yyyy-MM-dd') : undefined,
            date_to: range?.to && isValidDate(range.to) ? format(range.to, 'yyyy-MM-dd') : undefined,
        });
    };

    const handlePerPageChange = (value: string) => {
        applyFilters({ per_page: value });
    };

    const handleReset = () => {
        setSearchInput('');
        setResetSelectionKey((k) => k + 1);
        router.get('/posts', isTrashed ? { trashed: '1' } : {}, { preserveState: true, preserveScroll: true });
    };

    const handlePageClick = (url: string | null) => {
        if (!url) return;
        setResetSelectionKey((k) => k + 1);
        router.get(url, {}, { preserveState: true, preserveScroll: true });
    };

    const runBulkAction = (action: 'publish' | 'draft' | 'pending' | 'archived' | 'delete' | 'restore' | 'force_delete') => {
        const ids = selectedRows.map((r) => r.id).filter((id): id is number => typeof id === 'number');
        if (ids.length === 0) return;

        if (action === 'delete' && !window.confirm(`Pindahkan ${ids.length} postingan ke sampah?`)) return;
        if (action === 'force_delete' && !window.confirm(`Hapus permanen ${ids.length} postingan beserta gambar covernya?`)) return;

        router.post(
            '/posts/bulk-action',
            { ids, action },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedRows([]);
                    setResetSelectionKey((k) => k + 1);
                },
            },
        );
    };

    const activeCategoryName = filters.category
        ? categories.find((c) => String(c.id) === String(filters.category))?.name
        : undefined;
    const activeStatusLabel = filters.status
        ? STATUS_OPTIONS.find((s) => s.value === filters.status)?.label || filters.status
        : undefined;

    const activeChips: Array<{ key: string; label: string; onClear: () => void }> = [];
    if (filters.search) {
        activeChips.push({
            key: 'search',
            label: `Cari: "${filters.search}"`,
            onClear: () => {
                setSearchInput('');
                applyFilters({ search: undefined });
            },
        });
    }
    if (activeCategoryName) {
        activeChips.push({
            key: 'category',
            label: `Kategori: ${activeCategoryName}`,
            onClear: () => applyFilters({ category: undefined }),
        });
    }
    if (!isTrashed && activeStatusLabel) {
        activeChips.push({
            key: 'status',
            label: `Status: ${activeStatusLabel}`,
            onClear: () => applyFilters({ status: undefined }),
        });
    }
    if (filters.date_from) {
        const rangeLabel = filters.date_to ? `${filters.date_from} – ${filters.date_to}` : filters.date_from;
        activeChips.push({
            key: 'date',
            label: `Tanggal: ${rangeLabel}`,
            onClear: () => applyFilters({ date_from: undefined, date_to: undefined }),
        });
    }

    const tableData = useMemo(() => {
        if (Array.isArray(posts)) return posts;
        if (posts && Array.isArray(posts.data)) return posts.data;
        return [];
    }, [posts]);

    const pagination = useMemo(() => {
        if (posts && !Array.isArray(posts)) return posts as PaginatedPosts;
        return null;
    }, [posts]);

    const paginationData = useMemo(() => {
        if (!pagination) return null;
        return {
            last_page: pagination.last_page ?? pagination.meta?.last_page ?? 1,
            from: pagination.from ?? pagination.meta?.from ?? 0,
            to: pagination.to ?? pagination.meta?.to ?? 0,
            total: pagination.total ?? pagination.meta?.total ?? 0,
            per_page: pagination.per_page ?? pagination.meta?.per_page ?? 10,
            links: (Array.isArray(pagination.links) ? pagination.links : (pagination.meta?.links ?? [])) as PaginationLink[],
        };
    }, [pagination]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Postingan Blog" />
            <div className="px-4 py-6 sm:px-6">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <Heading title="Postingan Blog" description="Kelola artikel, jadwal kajian, tanya jawab, dan poster" />
                    {!isTrashed && (
                        <Button size="sm" className="w-fit shrink-0" asChild>
                            <Link href="/posts/create">
                                <CirclePlus className="mr-1.5 size-4" /> Tambah Postingan
                            </Link>
                        </Button>
                    )}
                </div>

                <div className="bg-card w-full rounded-xl border p-4 shadow-xs">
                    {/* Row 1: Segmented Tabs */}
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="bg-muted inline-flex items-center gap-1 rounded-lg p-1">
                            <button
                                type="button"
                                onClick={() => handleTabChange(false)}
                                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    !isTrashed
                                        ? 'bg-card text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Semua Postingan
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTabChange(true)}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isTrashed
                                        ? 'bg-card text-destructive shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Trash2 className="size-3.5" />
                                <span>Sampah</span>
                                {trashedCount > 0 && (
                                    <span
                                        className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold ${
                                            isTrashed
                                                ? 'bg-destructive/15 text-destructive'
                                                : 'bg-background text-foreground'
                                        }`}
                                    >
                                        {trashedCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {paginationData && (
                            <p className="text-muted-foreground text-xs">
                                <span className="text-foreground font-semibold tabular-nums">
                                    {paginationData.total}
                                </span>{' '}
                                postingan ditemukan
                            </p>
                        )}
                    </div>

                    {/* Row 2: Symmetrical Filter Bar */}
                    <div className="bg-muted/35 mb-4 rounded-lg border p-2.5">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-12">
                            <div
                                className={`relative ${
                                    isTrashed ? 'sm:col-span-2 lg:col-span-5' : 'sm:col-span-2 lg:col-span-4'
                                }`}
                            >
                                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                <Input
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari judul postingan..."
                                    className="bg-background h-9 pr-8 pl-9"
                                />
                                {searchInput && (
                                    <button
                                        type="button"
                                        aria-label="Hapus pencarian"
                                        onClick={() => setSearchInput('')}
                                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                )}
                            </div>

                            <div className={isTrashed ? 'lg:col-span-3' : 'lg:col-span-2'}>
                                <Select
                                    value={filters.category ? String(filters.category) : 'all'}
                                    onValueChange={handleCategoryChange}
                                >
                                    <SelectTrigger clearable={false} className="bg-background h-9 w-full">
                                        <SelectValue placeholder="Kategori" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Kategori</SelectItem>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat.id} value={String(cat.id)}>
                                                {cat.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {!isTrashed && (
                                <div className="lg:col-span-2">
                                    <Select value={filters.status ?? 'all'} onValueChange={handleStatusChange}>
                                        <SelectTrigger clearable={false} className="bg-background h-9 w-full">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Status</SelectItem>
                                            {STATUS_OPTIONS.map((opt) => (
                                                <SelectItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            <div className="sm:col-span-2 lg:col-span-4">
                                <DateRangePicker
                                    value={dateRange}
                                    onChange={handleDateChange}
                                    placeholder="Filter rentang tanggal"
                                    className="bg-background w-full"
                                />
                            </div>
                        </div>

                        {/* Active filter chips */}
                        {activeChips.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
                                {activeChips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        onClick={chip.onClear}
                                        className="bg-background border-border hover:border-destructive/50 hover:text-destructive inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors"
                                    >
                                        <span>{chip.label}</span>
                                        <X className="size-3" />
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="text-muted-foreground hover:text-foreground ml-auto inline-flex cursor-pointer items-center gap-1 text-xs font-medium"
                                >
                                    <RotateCcw className="size-3" /> Reset semua
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Bulk Action Bar */}
                    {selectedRows.length > 0 && (
                        <div className="bg-primary/5 border-primary/25 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm">
                            <span className="font-semibold">{selectedRows.length} postingan dipilih</span>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {isTrashed ? (
                                    <>
                                        <Button size="sm" variant="outline" onClick={() => runBulkAction('restore')}>
                                            <RotateCcw className="mr-1 size-3.5" /> Pulihkan
                                        </Button>
                                        <Button size="sm" variant="destructive" onClick={() => runBulkAction('force_delete')}>
                                            <Trash2 className="mr-1 size-3.5" /> Hapus Permanen
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button size="sm" variant="outline" onClick={() => runBulkAction('publish')}>
                                            Publish
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => runBulkAction('draft')}>
                                            Draft
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => runBulkAction('pending')}>
                                            Pending
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={() => runBulkAction('archived')}>
                                            Arsipkan
                                        </Button>
                                        <Button size="sm" variant="destructive" onClick={() => runBulkAction('delete')}>
                                            <Trash2 className="mr-1 size-3.5" /> Sampah
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Table */}
                    <DataTable
                        columns={columns}
                        data={tableData}
                        hidePagination
                        hideSearch
                        onSelectionChange={setSelectedRows}
                        selectionResetKey={resetSelectionKey}
                        meta={{
                            from: paginationData?.from,
                            isTrashed,
                            onPreview: (post: PostProps) => setPreviewPost(post),
                        }}
                    />

                    {/* Pagination Footer (includes Per Page cleanly) */}
                    {paginationData && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                            <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                                <span>
                                    Menampilkan {paginationData.from}–{paginationData.to} dari {paginationData.total} data
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <span>Baris:</span>
                                    <Select
                                        value={String(filters.per_page ?? paginationData.per_page ?? '10')}
                                        onValueChange={handlePerPageChange}
                                    >
                                        <SelectTrigger clearable={false} className="h-8 w-[76px] text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {PER_PAGE_OPTIONS.map((opt) => (
                                                <SelectItem key={opt} value={opt}>
                                                    {opt}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {paginationData.last_page > 1 && (
                                <div className="flex items-center gap-1">
                                    {paginationData.links.map((link, idx) => {
                                        const label = link.label
                                            .replace('&laquo;', '«')
                                            .replace('&raquo;', '»')
                                            .replace('Previous', 'Prev');

                                        return (
                                            <Button
                                                key={idx}
                                                variant={link.active ? 'default' : 'outline'}
                                                size="sm"
                                                disabled={!link.url}
                                                onClick={() => handlePageClick(link.url)}
                                                className="h-8 min-w-8 px-2.5 text-xs"
                                                dangerouslySetInnerHTML={{ __html: label }}
                                            />
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {previewPost && (
                <PreviewModal
                    open={!!previewPost}
                    onClose={() => setPreviewPost(null)}
                    title={previewPost.title}
                    description={previewPost.description}
                    imageSrc={previewPost.imageSrc}
                    tags={previewPost.tags}
                />
            )}
        </AppLayout>
    );
}
