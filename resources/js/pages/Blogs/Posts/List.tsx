import { CardGrid } from '@/components/blog/CardGrid';
import { CardList } from '@/components/blog/CardList';
import { EmptyPost } from '@/components/blog/EmptyPost';
import { GoldDivider } from '@/components/blog/GoldDivider';
import { QuranPromoModal } from '@/components/blog/QuranPromoModal';
import { SkeletonCardGrid, SkeletonCardList } from '@/components/blog/SkeletonCards';
import { Container } from '@/components/Container';
import { MultiSelect } from '@/components/multi-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import BlogLayout from '@/layouts/BlogLayout';
import { CategoryProps } from '@/pages/Categories/Partials/Type';
import { PostProps } from '@/pages/Posts/Partials/Type';
import { TagPropsSelect } from '@/pages/Tags/Partials/Type';
import { BreadcrumbItem } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Grid2x2, RotateCcw, Rows3, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    links: Array<{ url: string; label: string; active: boolean }>;
}

interface PaginationLinks {
    first?: string;
    last?: string;
    next?: string;
    prev?: string;
}

interface PaginatedPosts {
    data: PostProps[];
    meta: PaginationMeta;
    links: PaginationLinks;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Beranda', href: '/' },
    { title: 'Belajar Islam', href: '/belajar-islam' },
];

const List = ({
    tags,
    categories,
}: {
    tags: Array<TagPropsSelect>;
    categories: Array<CategoryProps>;
}) => {
    const getQueryParam = (key: string) => {
        if (typeof window === 'undefined') return null;
        const params = new URLSearchParams(window.location.search);
        return params.get(key);
    };

    const tagsSelected = getQueryParam('tags') ? getQueryParam('tags')!.split(',').map(String) : [];

    const [filter, setFilter] = useState({
        search: getQueryParam('search') || '',
        category: getQueryParam('category') || '',
        sorting: getQueryParam('sorting') || '',
        tags: tags.filter((tag) => tagsSelected.includes(tag.slug)).map((tag) => tag.value),
    });

    const [listStyle, setListStyle] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const { data: posts, meta, links } = usePage<{ posts: PaginatedPosts }>().props.posts;

    useEffect(() => {
        const removeStart = router.on('start', () => setIsLoading(true));
        const removeFinish = router.on('finish', () => setIsLoading(false));
        return () => {
            removeStart();
            removeFinish();
        };
    }, []);

    const search = async (type: string, data: string | string[]) => {
        const nextTagSlugs =
            type === 'tags'
                ? tags.filter((tag) => data.includes(tag.value)).map((tag) => tag.slug)
                : null;

        setFilter((prev) => {
            const updatedFilter = { ...prev, [type]: data };
            const tagSlugsForQuery =
                nextTagSlugs ??
                tags.filter((tag) => updatedFilter.tags.includes(tag.value)).map((tag) => tag.slug);

            const dataReady = Object.fromEntries(
                Object.entries({
                    search: updatedFilter.search || null,
                    category: updatedFilter.category || null,
                    sorting: updatedFilter.sorting || null,
                    tags: tagSlugsForQuery.length ? tagSlugsForQuery.join(',') : null,
                }).filter(([, v]) => Boolean(v)),
            );

            router.get('/belajar-islam', dataReady, {
                preserveState: true,
                preserveScroll: true,
            });
            return updatedFilter;
        });
    };

    const hasActiveFilter = Boolean(
        filter.search || filter.category || filter.sorting || filter.tags.length > 0,
    );

    const convertToTitle = () => {
        const category = getQueryParam('category');
        if (!category) return null;
        return category
            .replace(/-/g, ' ')
            .split(' ')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    const pageTitle = convertToTitle() || 'Belajar Islam';

    return (
        <>
            <QuranPromoModal />
            <Head title={pageTitle}>
                <meta name="author" content="Kajian Islam Sangatta" />
                <meta name="robots" content="index, follow" />
                <meta
                    head-key="description"
                    name="description"
                    content="Kajian Islam Sangatta, Kajian Islam Ilmiah, Belajar Islam, Al Quran, Hadits, Sesuai dengan Pemahaman Salaf"
                />
            </Head>

            {/* Minimalist Modern Archive Header */}
            <section className="pt-8 pb-6 lg:pt-12 lg:pb-8">
                <Container className="max-w-7xl">
                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                        <div className="max-w-2xl">
                            <div className="inline-flex items-center gap-2">
                                <span className="bg-gold inline-block h-1.5 w-1.5 rotate-45" />
                                <p className="text-gold-strong text-[11px] font-semibold tracking-[0.22em] uppercase">
                                    Pustaka Ilmiah
                                </p>
                            </div>
                            <h1 className="font-heading text-foreground mt-2 text-3xl font-bold tracking-tight lg:text-4xl">
                                {pageTitle}
                            </h1>
                            <p className="text-muted-foreground mt-2 text-sm lg:text-base">
                                Kumpulan artikel ilmiah, jadwal kajian, tanya jawab, dan poster
                                dakwah sesuai Al-Qur&apos;an dan As-Sunnah.
                            </p>
                        </div>

                        <div className="relative w-full lg:w-80">
                            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                            <Input
                                name="search"
                                placeholder="Cari tulisan..."
                                type="search"
                                className="bg-card rounded-full pl-10"
                                value={filter.search}
                                onChange={(e) => search('search', e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Category Quick Filter Pills */}
                    <div className="custom-scrollbar mt-7 flex items-center gap-2 overflow-x-auto pb-2">
                        <button
                            type="button"
                            onClick={() => search('category', '')}
                            className={`shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                                !filter.category
                                    ? 'bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-foreground hover:border-primary/40 border'
                            }`}
                        >
                            Semua
                        </button>
                        {categories.map((category) => {
                            const active = filter.category === category.slug;
                            return (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => search('category', category.slug)}
                                    className={`shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-foreground hover:border-primary/40 border'
                                    }`}
                                >
                                    {category.name}
                                </button>
                            );
                        })}
                    </div>

                    {/* Secondary Filters & View Switch */}
                    <div className="border-border/80 mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                            <div className="w-full sm:w-40">
                                <Select
                                    name="sorting"
                                    onValueChange={(value) => search('sorting', value)}
                                    value={filter.sorting}
                                >
                                    <SelectTrigger className="bg-card h-9 w-full rounded-full text-xs">
                                        <SelectValue placeholder="Urutkan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="desc">Terbaru</SelectItem>
                                        <SelectItem value="asc">Terlama</SelectItem>
                                        <SelectItem value="popular">Terpopuler</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="w-full sm:w-56">
                                <MultiSelect
                                    options={tags}
                                    onValueChange={(value) => search('tags', value)}
                                    defaultValue={filter.tags}
                                    placeholder="Filter Bab / Tag"
                                    variant="default"
                                    maxCount={2}
                                />
                            </div>

                            {hasActiveFilter && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground hover:text-primary rounded-full text-xs"
                                    asChild
                                >
                                    <Link href="/belajar-islam">
                                        <RotateCcw className="size-3.5" />
                                        Reset
                                    </Link>
                                </Button>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            <p className="text-muted-foreground text-xs sm:text-sm">
                                <span className="text-foreground font-semibold">
                                    {meta.from || 0}–{meta.to || 0}
                                </span>{' '}
                                dari <span className="text-primary font-semibold">{meta.total}</span>
                            </p>

                            <div className="border-border bg-card inline-flex rounded-full border p-0.5">
                                <button
                                    type="button"
                                    aria-label="Tampilan grid"
                                    aria-pressed={listStyle}
                                    onClick={() => setListStyle(true)}
                                    className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
                                        listStyle
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <Grid2x2 className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Tampilan daftar"
                                    aria-pressed={!listStyle}
                                    onClick={() => setListStyle(false)}
                                    className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
                                        !listStyle
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <Rows3 className="size-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </Container>
            </section>

            {/* Results */}
            <section className="pb-14">
                <Container className="max-w-7xl">
                    <div
                        className={`grid auto-rows-min gap-5 ${
                            listStyle ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                        }`}
                    >
                        {isLoading ? (
                            Array.from({ length: 6 }).map((_, i) =>
                                listStyle ? (
                                    <SkeletonCardGrid key={i} />
                                ) : (
                                    <SkeletonCardList key={i} />
                                ),
                            )
                        ) : posts.length > 0 ? (
                            posts.map((post) => (
                                <Link
                                    key={post.slug}
                                    href={route('blog.show', { post: post.slug })}
                                    className="block h-full"
                                >
                                    {listStyle ? (
                                        <CardGrid dataPost={post} />
                                    ) : (
                                        <CardList dataPost={post} />
                                    )}
                                </Link>
                            ))
                        ) : (
                            <div className="border-border bg-card col-span-full rounded-2xl border border-dashed py-14 text-center">
                                <EmptyPost>
                                    Afwan, postingan yang antum cari belum tersedia.
                                </EmptyPost>
                                <Button
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 mt-2 rounded-full"
                                    asChild
                                >
                                    <Link href="/belajar-islam">
                                        <RotateCcw className="size-4" />
                                        Reset Filter
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>

                    {meta.last_page > 1 && (
                        <div className="mt-12">
                            <GoldDivider className="mx-auto mb-8 max-w-xs" />
                            <Pagination>
                                <PaginationContent className="flex-wrap justify-center">
                                    <PaginationPrevious
                                        href={links.prev ?? '#'}
                                        className={
                                            !links.prev
                                                ? 'pointer-events-none opacity-45'
                                                : 'cursor-pointer'
                                        }
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (links.prev) {
                                                router.visit(links.prev, {
                                                    preserveState: true,
                                                    preserveScroll: false,
                                                });
                                            }
                                        }}
                                    />
                                    {meta.links.slice(1, -1).map((link, index) => (
                                        <PaginationItem key={index}>
                                            {link.url ? (
                                                <PaginationLink
                                                    href={link.url}
                                                    isActive={link.active}
                                                    className={
                                                        link.active
                                                            ? 'border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground'
                                                            : ''
                                                    }
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        router.visit(link.url, {
                                                            preserveState: true,
                                                            preserveScroll: false,
                                                        });
                                                    }}
                                                >
                                                    {link.label}
                                                </PaginationLink>
                                            ) : (
                                                <PaginationEllipsis />
                                            )}
                                        </PaginationItem>
                                    ))}
                                    <PaginationNext
                                        href={links.next ?? '#'}
                                        className={
                                            !links.next
                                                ? 'pointer-events-none opacity-45'
                                                : 'cursor-pointer'
                                        }
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (links.next) {
                                                router.visit(links.next, {
                                                    preserveState: true,
                                                    preserveScroll: false,
                                                });
                                            }
                                        }}
                                    />
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </Container>
            </section>
        </>
    );
};

export default List;

List.layout = (page: React.ReactNode) => <BlogLayout breadcrumbs={breadcrumbs} children={page} />;
