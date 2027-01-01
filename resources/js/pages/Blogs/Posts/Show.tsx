import Badge from '@/components/blog/Badge';
import { CardList } from '@/components/blog/CardList';
import { GoldDivider, SectionHeading } from '@/components/blog/GoldDivider';
import SocialMediaShare from '@/components/blog/SocialMediaShare';
import { Container } from '@/components/Container';
import useBookmark from '@/hooks/useBookmark';
import useRadio from '@/hooks/useRadio';
import useScroll from '@/hooks/useScroll';
import BlogLayout from '@/layouts/BlogLayout';
import { estimateReadingTime } from '@/lib/format';
import { getLimitTextContent } from '@/lib/utils';
import { PostProps } from '@/pages/Posts/Partials/Type';
import { BreadcrumbItem } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BookmarkCheck,
    BookmarkPlus,
    CalendarDays,
    ChartLine,
    ChevronDown,
    CircleUserRound,
    Clock,
    List,
    Share2,
} from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

const FONT_SCALES = [
    { key: 'sm', label: 'A-', scale: 0.92 },
    { key: 'md', label: 'A', scale: 1 },
    { key: 'lg', label: 'A+', scale: 1.14 },
] as const;

interface TocItem {
    id: string;
    text: string;
    level: 2 | 3;
}

function slugifyHeading(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

interface ShowProps {
    post: PostProps;
    previousPost?: PostProps | null;
    nextPost?: PostProps | null;
    relevantPosts: PostProps[];
}

export default function Show({ post, previousPost, nextPost, relevantPosts }: ShowProps) {
    const { bookmarks, addBookmark, removeBoomark } = useBookmark();
    const { channel } = useRadio();
    const hasPlayer = Boolean(channel.url || channel.file_path);
    const { props } = usePage<{ meta?: { url?: string }; ziggy?: { location?: string } }>();
    const shareUrl =
        props.meta?.url ||
        props.ziggy?.location ||
        (typeof window !== 'undefined' ? window.location.href : '');
    const articleRef = useRef<HTMLElement | null>(null);
    const articleContentRef = useRef<HTMLDivElement | null>(null);
    const { completion, progress } = useScroll(articleRef);
    const isBookmarked = bookmarks.some((item) => item.slug === post.slug);
    const readingMinutes = estimateReadingTime(post.description);
    const [fontScaleIdx, setFontScaleIdx] = useState(1);
    const [tocItems, setTocItems] = useState<TocItem[]>([]);
    const [tocOpen, setTocOpen] = useState(true);

    useEffect(() => {
        const container = articleContentRef.current;
        if (!container) {
            setTocItems([]);
            return;
        }

        const headings = Array.from(container.querySelectorAll('h2, h3')) as HTMLElement[];
        const seen = new Map<string, number>();
        const items: TocItem[] = [];

        headings.forEach((heading, idx) => {
            const text = (heading.textContent || '').replace(/\s+/g, ' ').trim();
            if (!text) return;

            let id = heading.id.trim();
            if (!id) {
                const base = slugifyHeading(text) || `bagian-${idx + 1}`;
                const count = seen.get(base) ?? 0;
                seen.set(base, count + 1);
                id = count === 0 ? base : `${base}-${count + 1}`;
                heading.id = id;
            } else {
                const count = seen.get(id) ?? 0;
                seen.set(id, count + 1);
                if (count > 0) {
                    id = `${id}-${count + 1}`;
                    heading.id = id;
                }
            }

            items.push({
                id,
                text,
                level: heading.tagName === 'H3' ? 3 : 2,
            });
        });

        setTocItems(items);
    }, [post.slug, post.description]);

    useEffect(() => {
        try {
            const saved = Number(localStorage.getItem('article-font-scale'));
            if (saved >= 0 && saved < FONT_SCALES.length) setFontScaleIdx(saved);
        } catch {
            // ignore storage errors
        }
    }, []);

    const changeFontScale = (delta: number) => {
        setFontScaleIdx((prev) => {
            const next = Math.min(FONT_SCALES.length - 1, Math.max(0, prev + delta));
            try {
                localStorage.setItem('article-font-scale', String(next));
            } catch {
                // ignore
            }
            return next;
        });
    };

    return (
        <>
            <Head title={post.title}>
                <meta head-key="description" name="description" content={getLimitTextContent(post.description, 200)} />
                <meta name="author" content="Kajian Islam Sangatta" />
                <meta head-key="og:title" property="og:title" content={`${post.title} - kajianislamsangatta.com`} />
                <meta head-key="og:description" property="og:description" content={getLimitTextContent(post.description, 200)} />
                <meta head-key="og:type" property="og:type" content="article" />
                <meta head-key="og:url" property="og:url" content={shareUrl} />
                <meta head-key="og:image" property="og:image" content={post.imageSrc} />
                <meta head-key="twitter:card" name="twitter:card" content="summary_large_image" />
                <meta head-key="twitter:title" name="twitter:title" content={`${post.title} - kajianislamsangatta.com`} />
                <meta head-key="twitter:description" name="twitter:description" content={getLimitTextContent(post.description, 200)} />
                <meta head-key="twitter:image" name="twitter:image" content={post.imageSrc} />
                {shareUrl && <link head-key="canonical" rel="canonical" href={shareUrl} />}
            </Head>

            {/* Floating Font-Size Control (opposite ScrollUp button) */}
            <div
                role="group"
                aria-label="Ukuran teks artikel"
                className={`border-border bg-card/90 fixed left-4 z-40 inline-flex items-center gap-0.5 rounded-full border p-1 shadow-md backdrop-blur-md transition-all duration-150 sm:left-6 ${
                    hasPlayer ? 'bottom-28 sm:bottom-24' : 'bottom-5 sm:bottom-6'
                }`}
            >
                <button
                    type="button"
                    aria-label="Perkecil huruf"
                    disabled={fontScaleIdx === 0}
                    onClick={() => changeFontScale(-1)}
                    className="text-foreground hover:bg-secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                >
                    A-
                </button>
                <span className="text-gold-strong min-w-[1.5rem] text-center font-mono text-[10px] font-semibold">
                    {FONT_SCALES[fontScaleIdx].label}
                </span>
                <button
                    type="button"
                    aria-label="Perbesar huruf"
                    disabled={fontScaleIdx === FONT_SCALES.length - 1}
                    onClick={() => changeFontScale(1)}
                    className="text-foreground hover:bg-secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                >
                    A+
                </button>
            </div>

            {/* Reading progress */}
            <div
                className={`${progress ? 'fixed' : 'hidden'} top-0 left-0 z-50 h-1 w-full bg-transparent`}
                aria-hidden="true"
            >
                <div
                    style={{ width: `${completion}%` }}
                    className="bg-gold h-full transition-all duration-150"
                />
            </div>

            <article ref={articleRef} className="py-8 lg:py-14">
                <Container className="max-w-3xl">
                    <header className="text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                            <Link
                                href={route('blog.list', {
                                    category: post.category?.slug || '',
                                })}
                            >
                                <Badge variant="gold">{post.category?.name || 'Artikel'}</Badge>
                            </Link>
                            {post.tags?.map((tag, index) => (
                                <Badge key={index}>{tag.label}</Badge>
                            ))}
                        </div>

                        <h1 className="font-heading text-foreground mt-4 text-2xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-[42px]">
                            {post.title}
                        </h1>

                        <GoldDivider className="mx-auto my-6 max-w-44" />

                        <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm">
                            {post.user?.name && (
                                <span className="text-foreground inline-flex items-center gap-1.5 font-medium">
                                    <CircleUserRound className="text-primary size-4" />
                                    {post.user.name}
                                </span>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarDays className="size-4" />
                                {post.created_at}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <ChartLine className="size-4" />
                                {post.views} dibaca
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Clock className="size-4" />
                                {readingMinutes} menit baca
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    isBookmarked
                                        ? removeBoomark(post.slug)
                                        : addBookmark({
                                              slug: post.slug,
                                              title: post.title,
                                              image: post.imageSrc,
                                          })
                                }
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                                    isBookmarked
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-foreground hover:border-primary hover:text-primary'
                                }`}
                            >
                                {isBookmarked ? (
                                    <>
                                        <BookmarkCheck className="size-3.5" />
                                        Tersimpan
                                    </>
                                ) : (
                                    <>
                                        <BookmarkPlus className="size-3.5" />
                                        Simpan
                                    </>
                                )}
                            </button>
                        </div>
                    </header>
                </Container>

                {post.imageSrc && (
                    <Container className="mt-8 max-w-4xl">
                        <figure className="border-border bg-card overflow-hidden rounded-2xl border p-1.5 sm:p-2">
                            <img
                                src={post.imageSrc}
                                alt={post.title}
                                decoding="async"
                                fetchPriority="high"
                                className="h-auto w-full rounded-xl object-cover"
                            />
                        </figure>
                    </Container>
                )}

                <Container className="mt-8 max-w-3xl lg:mt-10">
                    <div className="mx-auto max-w-[65ch]">
                        {tocItems.length >= 2 && (
                            <nav
                                aria-label="Daftar isi artikel"
                                className="border-border bg-card mb-8 rounded-2xl border p-4 sm:p-5"
                            >
                                <button
                                    type="button"
                                    onClick={() => setTocOpen((open) => !open)}
                                    aria-expanded={tocOpen}
                                    className="text-foreground flex w-full cursor-pointer items-center justify-between gap-3 text-left text-sm font-bold"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <List className="text-gold-strong size-4" />
                                        <span>Daftar Isi</span>
                                        <span className="text-muted-foreground font-mono text-xs font-medium">
                                            ({tocItems.length})
                                        </span>
                                    </span>
                                    <ChevronDown
                                        className={`text-muted-foreground size-4 transition-transform duration-200 ${
                                            tocOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                                <div className="kis-collapse" data-open={tocOpen ? 'true' : 'false'}>
                                    <div className="kis-collapse-inner">
                                        <ol className="border-border mt-3 space-y-1.5 border-t pt-3 text-sm">
                                            {tocItems.map((item) => (
                                                <li
                                                    key={item.id}
                                                    className={item.level === 3 ? 'pl-4' : ''}
                                                >
                                                    <a
                                                        href={`#${item.id}`}
                                                        className="text-muted-foreground hover:text-primary inline-flex items-baseline gap-2 leading-snug transition-colors"
                                                    >
                                                        <span className="bg-gold/70 mt-1.5 inline-block size-1.5 shrink-0 rounded-full" />
                                                        <span>{item.text}</span>
                                                    </a>
                                                </li>
                                            ))}
                                        </ol>
                                    </div>
                                </div>
                            </nav>
                        )}

                        <div
                            ref={articleContentRef}
                            dangerouslySetInnerHTML={{ __html: post.description }}
                            style={
                                {
                                    '--article-scale': FONT_SCALES[fontScaleIdx].scale,
                                } as CSSProperties
                            }
                            className="article-prose overflow-hidden transition-[font-size] duration-150"
                        />

                        <div className="border-border mt-10 flex flex-wrap items-center justify-between gap-4 border-y py-5">
                            <div className="text-foreground flex items-center gap-2 text-sm font-semibold">
                                <Share2 className="text-gold-strong size-4" />
                                <span>Sebarkan faedah ini</span>
                            </div>
                            <SocialMediaShare post={post} />
                        </div>

                        {(previousPost || nextPost) && (
                            <nav
                                aria-label="Navigasi artikel"
                                className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2"
                            >
                                {previousPost ? (
                                    <Link
                                        href={route('blog.show', { post: previousPost.slug })}
                                        className="group border-border bg-card hover:border-primary/50 flex flex-col rounded-2xl border p-4 transition-colors"
                                    >
                                        <span className="text-gold-strong inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
                                            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                                            Sebelumnya
                                        </span>
                                        <p className="font-heading text-foreground group-hover:text-primary mt-1.5 line-clamp-2 text-sm font-bold transition-colors">
                                            {previousPost.title}
                                        </p>
                                    </Link>
                                ) : (
                                    <div />
                                )}

                                {nextPost && (
                                    <Link
                                        href={route('blog.show', { post: nextPost.slug })}
                                        className="group border-border bg-card hover:border-primary/50 flex flex-col items-end rounded-2xl border p-4 text-right transition-colors"
                                    >
                                        <span className="text-gold-strong inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
                                            Berikutnya
                                            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                                        </span>
                                        <p className="font-heading text-foreground group-hover:text-primary mt-1.5 line-clamp-2 text-sm font-bold transition-colors">
                                            {nextPost.title}
                                        </p>
                                    </Link>
                                )}
                            </nav>
                        )}
                    </div>
                </Container>
            </article>

            {relevantPosts.length > 0 && (
                <section className="border-border bg-secondary/45 border-t py-12 lg:py-16">
                    <Container className="max-w-4xl">
                        <SectionHeading
                            kicker="Bacaan Terkait"
                            title="Artikel Lainnya"
                            subtitle="Perluas pembahasan dengan tulisan-tulisan terkait."
                        />
                        <div className="mt-7 grid gap-4">
                            {relevantPosts.map((relevantPost) => (
                                <Link
                                    key={relevantPost.slug}
                                    href={route('blog.show', { post: relevantPost.slug })}
                                >
                                    <CardList dataPost={relevantPost} />
                                </Link>
                            ))}
                        </div>
                    </Container>
                </section>
            )}
        </>
    );
}

Show.layout = (page: any) => {
    const category = page.props?.post?.category;
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Beranda', href: '/' },
        { title: 'Belajar Islam', href: '/belajar-islam' },
        ...(category
            ? [{ title: category.name, href: `/belajar-islam?category=${category.slug}` }]
            : []),
    ];
    return <BlogLayout breadcrumbs={breadcrumbs} children={page} />;
};
