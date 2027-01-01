import { EqualizerBars } from '@/components/blog/EqualizerBars';
import { GoldDivider, SectionHeading } from '@/components/blog/GoldDivider';
import { PosterLightbox } from '@/components/blog/PosterLightbox';
import { QuranPromoModal } from '@/components/blog/QuranPromoModal';
import { Container } from '@/components/Container';
import useBookmark from '@/hooks/useBookmark';
import useRadio from '@/hooks/useRadio';
import { getHijriDate, parseIndoDate, parseRecordingTitle } from '@/lib/format';
import { asset, getLimitTextContent } from '@/lib/utils';
import BlogLayout from '@/layouts/BlogLayout';
import { BannerProps } from '@/pages/Banner/Index';
import { PostProps } from '@/pages/Posts/Partials/Type';
// @ts-ignore
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    BookmarkCheck,
    BookmarkPlus,
    BookOpen,
    CalendarDays,
    ChartLine,
    ChevronLeft,
    ChevronRight,
    Clock,
    Headphones,
    Mic,
    Play,
    Radio,
    Send,
    Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Banner } from './Partials/Banner';

interface IndexProps {
    posts: PostProps[];
    jadwalKajian: PostProps[];
    qna: PostProps[];
    poster: PostProps[];
    banner: BannerProps[];
    liveChannels: any[];
    recordings: any[];
}

const BookmarkIconBtn = ({ post }: { post: PostProps }) => {
    const { bookmarks, addBookmark, removeBoomark } = useBookmark();
    const isBookmarked = bookmarks.some((item) => item.slug === post.slug);

    return (
        <button
            type="button"
            aria-label={isBookmarked ? 'Hapus dari daftar bacaan' : 'Simpan artikel'}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isBookmarked) {
                    removeBoomark(post.slug);
                } else {
                    addBookmark({
                        slug: post.slug,
                        title: post.title,
                        image: post.imageSrc,
                    });
                }
            }}
            className="text-muted-foreground hover:bg-secondary hover:text-primary inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
        >
            {isBookmarked ? (
                <BookmarkCheck className="text-primary size-4" />
            ) : (
                <BookmarkPlus className="size-4" />
            )}
        </button>
    );
};

const shortcuts = [
    {
        label: 'Al-Quran',
        desc: 'Baca bebas iklan',
        href: '/al-quran',
        icon: BookOpen,
    },
    {
        label: 'Audio Kajian',
        desc: 'Arsip rekaman',
        href: '/audio',
        icon: Mic,
    },
    {
        label: 'Jadwal',
        desc: 'Taklim & dauroh',
        href: '/belajar-islam?category=info-taklim',
        icon: CalendarDays,
    },
    {
        label: 'Pustaka',
        desc: 'Artikel & tanya jawab',
        href: '/belajar-islam',
        icon: Sparkles,
    },
];

const Index = ({
    posts,
    jadwalKajian,
    qna,
    poster,
    banner,
    liveChannels = [],
    recordings = [],
}: IndexProps) => {
    const { setChannelPlay, setPlaylist, channel: activeChannel, channelUpdates } = useRadio();
    const [selectedChannelIdx, setSelectedChannelIdx] = useState(0);
    const [activePoster, setActivePoster] = useState<PostProps | null>(null);
    const [hijriToday, setHijriToday] = useState<string | null>(null);
    const posterSwiperRef = useRef<SwiperType | null>(null);

    useEffect(() => {
        setHijriToday(getHijriDate());
    }, []);

    const safeChannels = (Array.isArray(liveChannels) ? liveChannels : []).map((ch) => {
        const update = channelUpdates[ch.id];
        if (!update) return ch;
        return {
            ...ch,
            ...update,
            currentlisteners: update.stats?.listeners ?? ch.currentlisteners ?? 0,
            servertitle: update.stats?.name ?? ch.servertitle ?? ch.name,
            songtitle: update.stats?.description ?? ch.songtitle ?? ch.description,
            stats: {
                name: update.stats?.name ?? ch.stats?.name ?? ch.servertitle ?? ch.name,
                listeners: update.stats?.listeners ?? ch.stats?.listeners ?? ch.currentlisteners ?? 0,
                description:
                    update.stats?.description ??
                    ch.stats?.description ??
                    ch.songtitle ??
                    ch.description ??
                    '',
            },
        };
    });
    const prioritizedChannels = [...safeChannels].sort((a, b) =>
        a.status === 'live' && b.status !== 'live' ? -1 : b.status === 'live' && a.status !== 'live' ? 1 : 0,
    );
    const currentStudioChannel =
        prioritizedChannels[selectedChannelIdx] || prioritizedChannels[0] || null;

    const handlePlayStudioChannel = (ch: any) => {
        if (!ch) return;
        setChannelPlay({
            id: ch.id,
            name: ch.name,
            url: ch.url,
            description: ch.description,
            status: ch.status,
            image: ch.image,
            type: 'live',
            stats: {
                name: ch.stats?.name || ch.servertitle || ch.name,
                listeners: ch.stats?.listeners ?? ch.currentlisteners ?? 0,
                description: ch.stats?.description || ch.songtitle || ch.description || '',
            },
        });
    };

    const handlePlayRecording = (rec: any) => {
        const playlist = recordings.map((item: any) => ({
            id: item.id,
            name: item.title,
            file_path: item.file_path,
            description: item.channel ? `Dari Channel: ${item.channel.name}` : 'Audio Kajian',
            image: '/assets/logo-kis-new.png',
            type: 'recording' as const,
            stats: {
                name: item.title,
                listeners: 0,
                description: parseIndoDate(item.created_at).full,
            },
        }));
        const index = playlist.findIndex((r: any) => r.id === rec.id);
        setPlaylist(playlist, index >= 0 ? index : 0);
    };

    const featuredPost = posts[0];
    const sidePosts = posts.slice(1);
    const topRecordings = recordings.slice(0, 3);

    return (
        <>
            <Head title="Beranda">
                <meta name="author" content="Kajian Islam Sangatta" />
                <meta name="robots" content="index, follow" />
                <meta
                    head-key="description"
                    name="description"
                    content="Kajian Islam Sangatta, Kajian Islam Ilmiah, Belajar Islam, Al Quran, Hadits, Sesuai dengan Pemahaman Salaf"
                />
            </Head>

            <QuranPromoModal />

            <h1 className="sr-only">Kajian Islam Sangatta - kajianislamsangatta.com</h1>

            {/* 1. BENTO HERO: Carousel + Live Studio & Quick Portals */}
            <section className="pt-5 pb-10 lg:pt-8 lg:pb-14">
                <Container className="max-w-7xl">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
                        {/* Left Hero Banner (8 cols) */}
                        <div className="lg:col-span-8">
                            {banner.length > 0 ? (
                                <Banner bannerData={banner} />
                            ) : (
                                <div className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground border-gold/30 flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border p-8 text-center lg:min-h-[420px]">
                                    <span className="flex size-20 items-center justify-center rounded-2xl bg-white p-1.5">
                                        <img
                                            src={asset('assets/logo-kis-new.png')}
                                            alt="Kajian Islam Sangatta"
                                            className="h-full w-full object-contain"
                                        />
                                    </span>
                                    <h2 className="font-heading mt-5 text-3xl font-bold lg:text-4xl">
                                        Kajian Islam Sangatta
                                    </h2>
                                    <GoldDivider tone="brand" className="my-4 w-40" />
                                    <p className="text-brand-deep-foreground/80 max-w-md text-sm sm:text-base">
                                        Media belajar Islam untuk memperdalam pemahaman
                                        Al-Qur&apos;an dan As-Sunnah sesuai pemahaman Salaf.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Right Bento Stack (4 cols) */}
                        <div className="flex flex-col gap-4 lg:col-span-4">
                            {/* Radio Studio Card */}
                            <div className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground border-gold/35 flex flex-1 flex-col justify-between rounded-2xl border p-5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-2">
                                        <span
                                            className={`size-2 rounded-full ${
                                                currentStudioChannel?.status === 'live'
                                                    ? 'bg-gold ring-gold/30 ring-4'
                                                    : 'bg-brand-deep-foreground/40'
                                            }`}
                                        />
                                        <span
                                            className={`text-[11px] font-bold tracking-[0.2em] uppercase ${
                                                currentStudioChannel?.status === 'live'
                                                    ? 'text-gold'
                                                    : 'text-brand-deep-foreground/70'
                                            }`}
                                        >
                                            {currentStudioChannel?.status === 'live'
                                                ? 'Siaran Langsung'
                                                : currentStudioChannel?.status === 'record'
                                                  ? 'Rekaman Kajian'
                                                  : 'Radio Studio'}
                                        </span>
                                    </div>
                                    <Link
                                        href="/radio-online"
                                        className="text-brand-deep-foreground/75 hover:text-gold inline-flex items-center gap-1 text-xs font-medium transition-colors"
                                    >
                                        Semua Channel
                                        <ArrowUpRight className="size-3.5" />
                                    </Link>
                                </div>

                                {currentStudioChannel ? (
                                    <div className="my-4">
                                        {prioritizedChannels.length > 1 && (
                                            <div className="mb-3 flex flex-wrap gap-1.5">
                                                {prioritizedChannels.slice(0, 3).map((ch, idx) => (
                                                    <button
                                                        key={ch.id}
                                                        type="button"
                                                        onClick={() => setSelectedChannelIdx(idx)}
                                                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                                            idx === selectedChannelIdx
                                                                ? 'bg-gold text-gold-foreground'
                                                                : 'bg-brand-deep-foreground/10 text-brand-deep-foreground/75 hover:bg-brand-deep-foreground/20'
                                                        }`}
                                                    >
                                                        {ch.name.replace(/^Radio\s+/i, '')}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        <div className="flex items-start gap-3">
                                            {currentStudioChannel.image && (
                                                <img
                                                    src={currentStudioChannel.image}
                                                    alt={currentStudioChannel.name}
                                                    className="border-gold/40 size-12 shrink-0 rounded-xl border object-cover"
                                                />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <h2 className="font-heading truncate text-base font-bold">
                                                    {currentStudioChannel.name}
                                                </h2>
                                                <p className="text-brand-deep-foreground/75 mt-0.5 line-clamp-2 text-xs leading-relaxed">
                                                    {currentStudioChannel.songtitle ||
                                                        currentStudioChannel.stats?.description ||
                                                        currentStudioChannel.description ||
                                                        'Simak kajian Islam ilmiah.'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="my-4">
                                        <p className="font-heading text-base font-bold">
                                            Radio Islam Sangatta
                                        </p>
                                        <p className="text-brand-deep-foreground/75 mt-1 text-xs">
                                            Dengarkan siaran langsung kajian ilmiah atau simak arsip
                                            rekaman.
                                        </p>
                                    </div>
                                )}

                                <div className="flex items-center justify-between gap-3">
                                    {currentStudioChannel ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handlePlayStudioChannel(currentStudioChannel)
                                            }
                                            className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors"
                                        >
                                            {activeChannel?.id === currentStudioChannel.id &&
                                            activeChannel?.type !== 'recording' ? (
                                                <>
                                                    <EqualizerBars playing className="h-3" />
                                                    <span>Sedang Diputar</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Play className="size-3.5 fill-current" />
                                                    <span>Dengarkan</span>
                                                </>
                                            )}
                                        </button>
                                    ) : (
                                        <Link
                                            href="/radio-online"
                                            className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors"
                                        >
                                            <Radio className="size-3.5" />
                                            <span>Buka Radio</span>
                                        </Link>
                                    )}

                                    {currentStudioChannel && (
                                        <span className="text-brand-deep-foreground/70 inline-flex items-center gap-1.5 text-xs">
                                            <Headphones className="text-gold size-3.5" />
                                            {currentStudioChannel.currentlisteners ??
                                                currentStudioChannel.stats?.listeners ??
                                                0}{' '}
                                            pendengar
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* 2x2 Quick Bento Tiles */}
                            <div className="grid grid-cols-2 gap-2.5">
                                {shortcuts.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.label}
                                            href={item.href}
                                            className="group border-border bg-card hover:border-primary/50 flex flex-col justify-between rounded-2xl border p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground inline-flex size-8 items-center justify-center rounded-xl transition-colors">
                                                    <Icon className="size-4" />
                                                </span>
                                                <ArrowUpRight className="text-muted-foreground group-hover:text-primary size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                            </div>
                                            <div className="mt-2.5">
                                                <p className="text-foreground text-xs font-bold sm:text-sm">
                                                    {item.label}
                                                </p>
                                                <p className="text-muted-foreground truncate text-[11px]">
                                                    {item.desc}
                                                </p>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </Container>
            </section>

            {/* 2. AGENDA & DAUROH — Visual 3-Col Cards */}
            {jadwalKajian.length > 0 && (
                <section id="jadwal-kajian" className="border-border/70 border-t py-12 lg:py-16">
                    <Container className="max-w-7xl">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <SectionHeading
                                kicker="Agenda & Dauroh"
                                title="Jadwal Kajian Terdekat"
                                subtitle="Ikuti majelis ilmu rutin dan dauroh ilmiah bersama para asatidz."
                            />
                            <div className="flex flex-wrap items-center gap-2.5">
                                {hijriToday && (
                                    <span className="border-gold/35 bg-gold/10 text-gold-strong inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold">
                                        <span className="bg-gold size-1.5 rotate-45" aria-hidden="true" />
                                        {hijriToday}
                                    </span>
                                )}
                                <Link
                                    href="/belajar-islam?category=info-taklim"
                                    className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                                >
                                    Semua Jadwal <ArrowRight className="size-4" />
                                </Link>
                            </div>
                        </div>

                        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {jadwalKajian.map((item) => {
                                const parsedDate = parseIndoDate(item.created_at);
                                return (
                                    <Link
                                        key={item.slug}
                                        href={route('blog.show', { post: item.slug })}
                                        className="group border-border bg-card hover:border-primary/45 flex flex-col overflow-hidden rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                                    >
                                        <div className="bg-secondary relative aspect-[16/10] w-full overflow-hidden">
                                            {item.imageSrc ? (
                                                <img
                                                    src={item.imageSrc}
                                                    alt={item.title}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <div className="bg-brand-deep text-gold flex h-full w-full items-center justify-center">
                                                    <CalendarDays className="size-10 opacity-70" />
                                                </div>
                                            )}

                                            {/* Date Floating Pill */}
                                            <div className="bg-brand-deep/95 text-brand-deep-foreground border-gold/50 absolute top-3 left-3 flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold backdrop-blur-sm">
                                                <span className="text-gold">{parsedDate.day}</span>
                                                <span>{parsedDate.month}</span>
                                            </div>
                                        </div>

                                        <div className="flex flex-1 flex-col p-4 sm:p-5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="bg-gold/15 text-gold-strong rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                                                    {item.category?.name || 'Info Kajian'}
                                                </span>
                                                <span className="text-muted-foreground text-xs">
                                                    {parsedDate.full}
                                                </span>
                                            </div>
                                            <h3 className="font-heading text-foreground group-hover:text-primary mt-2.5 line-clamp-2 text-base leading-snug font-bold transition-colors sm:text-lg">
                                                {item.title}
                                            </h3>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </Container>
                </section>
            )}

            {/* 3. PODCAST & AUDIO KAJIAN — Deep Emerald Showcase */}
            {topRecordings.length > 0 && (
                <section className="py-4 lg:py-6">
                    <Container className="max-w-7xl">
                        <div className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground border-gold/35 overflow-hidden rounded-3xl border p-6 sm:p-8 lg:p-10">
                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <SectionHeading
                                    kicker="Audio Pilihan"
                                    title="Rekaman Kajian Terbaru"
                                    subtitle="Simak kembali rekaman audio kajian kapan saja."
                                    tone="brand"
                                />
                                <Link
                                    href="/audio"
                                    className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm"
                                >
                                    Semua Audio ({recordings.length}+)
                                    <ArrowRight className="size-4" />
                                </Link>
                            </div>

                            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
                                {topRecordings.map((rec) => {
                                    const parsed = parseRecordingTitle(rec.title);
                                    const isPlaying =
                                        activeChannel?.id === rec.id &&
                                        activeChannel?.type === 'recording';
                                    const dateInfo = parseIndoDate(rec.created_at);

                                    return (
                                        <button
                                            key={rec.id}
                                            type="button"
                                            onClick={() => handlePlayRecording(rec)}
                                            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-150 ${
                                                isPlaying
                                                    ? 'border-gold bg-[#052a18]'
                                                    : 'border-brand-deep-foreground/15 bg-[#052a18]/75 hover:border-gold/60'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span
                                                        className={`inline-flex size-10 items-center justify-center rounded-full transition-colors ${
                                                            isPlaying
                                                                ? 'bg-gold text-gold-foreground'
                                                                : 'bg-gold/15 text-gold group-hover:bg-gold group-hover:text-gold-foreground'
                                                        }`}
                                                    >
                                                        {isPlaying ? (
                                                            <EqualizerBars playing className="h-3.5" />
                                                        ) : (
                                                            <Play className="ml-0.5 size-4 fill-current" />
                                                        )}
                                                    </span>
                                                    <span className="text-brand-deep-foreground/65 text-xs">
                                                        {dateInfo.full}
                                                    </span>
                                                </div>

                                                <h3 className="font-heading text-brand-deep-foreground group-hover:text-gold mt-4 line-clamp-2 text-base leading-snug font-bold transition-colors">
                                                    {parsed.headline}
                                                </h3>
                                            </div>

                                            <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-brand-deep-foreground/10">
                                                <p className="text-brand-deep-foreground/75 truncate text-xs">
                                                    {parsed.speaker || rec.channel?.name || 'Kajian Islam Sangatta'}
                                                </p>
                                                <Mic className="text-gold/70 size-3.5 shrink-0" />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </Container>
                </section>
            )}

            {/* 4. ARTIKEL & TULISAN PILIHAN — Asymmetric Editorial */}
            {posts.length > 0 && (
                <section className="py-12 lg:py-16">
                    <Container className="max-w-7xl">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <SectionHeading
                                kicker="Pustaka Ilmiah"
                                title="Artikel & Faedah Terbaru"
                                subtitle="Bacaan pilihan untuk memperkuat akidah, ibadah, dan akhlak."
                            />
                            <Link
                                href="/belajar-islam?category=artikel"
                                className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                            >
                                Jelajahi Artikel <ArrowRight className="size-4" />
                            </Link>
                        </div>

                        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
                            {/* Featured */}
                            {featuredPost && (
                                <article className="lg:col-span-7">
                                    <Link
                                        href={route('blog.show', { post: featuredPost.slug })}
                                        className="group block"
                                    >
                                        <div className="bg-secondary aspect-[16/10] w-full overflow-hidden rounded-2xl">
                                            <img
                                                src={featuredPost.imageSrc}
                                                alt={featuredPost.title}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                            />
                                        </div>
                                        <div className="mt-5">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-3 text-xs">
                                                    <span className="bg-gold/15 text-gold-strong rounded-full px-3 py-1 font-semibold">
                                                        {featuredPost.category?.name || 'Artikel'}
                                                    </span>
                                                    <span className="text-muted-foreground inline-flex items-center gap-1">
                                                        <Clock className="size-3.5" />
                                                        {featuredPost.created_at}
                                                    </span>
                                                    <span className="text-muted-foreground inline-flex items-center gap-1">
                                                        <ChartLine className="size-3.5" />
                                                        {featuredPost.views}
                                                    </span>
                                                </div>
                                                <BookmarkIconBtn post={featuredPost} />
                                            </div>
                                            <h3 className="font-heading text-foreground group-hover:text-primary mt-3 text-2xl leading-snug font-bold transition-colors lg:text-3xl">
                                                <span className="kis-editorial-title">
                                                    {featuredPost.title}
                                                </span>
                                            </h3>
                                            <p className="text-muted-foreground mt-2.5 line-clamp-3 text-sm leading-relaxed sm:text-base">
                                                {getLimitTextContent(featuredPost.description, 200)}
                                            </p>
                                        </div>
                                    </Link>
                                </article>
                            )}

                            {/* Numbered Editorial Feed */}
                            <div className="divide-border flex flex-col divide-y lg:col-span-5">
                                {sidePosts.map((post, idx) => (
                                    <article
                                        key={post.slug}
                                        className="py-5 first:pt-0 last:pb-0"
                                    >
                                        <Link
                                            href={route('blog.show', { post: post.slug })}
                                            className="group flex items-start gap-4"
                                        >
                                            <span className="font-heading text-gold-strong/70 hidden pt-1 text-xl font-bold sm:block">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-gold-strong text-[11px] font-semibold tracking-wider uppercase">
                                                        {post.category?.name || 'Artikel'}
                                                    </span>
                                                    <BookmarkIconBtn post={post} />
                                                </div>
                                                <h3 className="font-heading text-foreground group-hover:text-primary mt-1 line-clamp-2 text-base leading-snug font-bold transition-colors sm:text-lg">
                                                    <span className="kis-editorial-title">
                                                        {post.title}
                                                    </span>
                                                </h3>
                                                <div className="text-muted-foreground mt-2 flex items-center gap-3 text-xs">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="size-3.5" />
                                                        {post.created_at}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <ChartLine className="size-3.5" />
                                                        {post.views}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="bg-secondary h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-28">
                                                <img
                                                    src={post.imageSrc}
                                                    alt={post.title}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                                                />
                                            </div>
                                        </Link>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </Container>
                </section>
            )}

            {/* 5. GALERI POSTER DAKWAH — Interactive Carousel */}
            {poster.length > 0 && (
                <section className="border-border/70 bg-secondary/45 border-y py-12 lg:py-16">
                    <Container className="max-w-7xl">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <SectionHeading
                                kicker="Galeri Visual"
                                title="Poster Dakwah"
                                subtitle="Nasihat ringkas yang siap disimpan dan disebarluaskan."
                            />
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    aria-label="Poster sebelumnya"
                                    onClick={() => posterSwiperRef.current?.slidePrev()}
                                    className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors"
                                >
                                    <ChevronLeft className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Poster berikutnya"
                                    onClick={() => posterSwiperRef.current?.slideNext()}
                                    className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors"
                                >
                                    <ChevronRight className="size-4" />
                                </button>
                                <Link
                                    href="/belajar-islam?category=poster"
                                    className="border-border bg-card text-foreground hover:border-primary hover:text-primary ml-1 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                                >
                                    Semua Poster <ArrowRight className="size-4" />
                                </Link>
                            </div>
                        </div>

                        <div className="mt-8">
                            <Swiper
                                onSwiper={(swiper) => {
                                    posterSwiperRef.current = swiper;
                                }}
                                className="kis-poster-swiper"
                                spaceBetween={16}
                                slidesPerView={1.3}
                                breakpoints={{
                                    640: { slidesPerView: 2.3, spaceBetween: 18 },
                                    1024: { slidesPerView: 4, spaceBetween: 20 },
                                }}
                                modules={[Navigation]}
                            >
                                {poster.map((dataPoster) => (
                                    <SwiperSlide key={dataPoster.slug}>
                                        <button
                                            type="button"
                                            onClick={() => setActivePoster(dataPoster)}
                                            className="group border-border bg-card relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-2xl border text-left"
                                        >
                                            <img
                                                src={dataPoster.imageSrc}
                                                alt={dataPoster.title}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                            />
                                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 pt-12">
                                                <p className="font-heading line-clamp-2 text-sm font-semibold text-white">
                                                    {dataPoster.title}
                                                </p>
                                            </div>
                                        </button>
                                    </SwiperSlide>
                                ))}
                            </Swiper>
                        </div>

                        <PosterLightbox
                            poster={activePoster}
                            onOpenChange={(open) => {
                                if (!open) setActivePoster(null);
                            }}
                        />
                    </Container>
                </section>
            )}

            {/* 6. TANYA JAWAB (only when available) */}
            {qna.length > 0 && (
                <section className="py-12 lg:py-16">
                    <Container className="max-w-7xl">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <SectionHeading
                                kicker="Tanya Jawab"
                                title="Problematika Ummat"
                                subtitle="Jawaban singkat dan lugas seputar akidah, fikih, dan muamalah."
                            />
                            <Link
                                href="/belajar-islam?category=tanya-jawab"
                                className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                            >
                                Semua Tanya Jawab <ArrowRight className="size-4" />
                            </Link>
                        </div>

                        <div className="mt-8 grid gap-4 md:grid-cols-2">
                            {qna.map((item, idx) => (
                                <Link
                                    key={item.slug}
                                    href={route('blog.show', { post: item.slug })}
                                    className="group border-border bg-card hover:border-primary/45 flex flex-col rounded-2xl border p-5 transition-colors"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="bg-brand-deep text-gold font-heading inline-flex size-8 items-center justify-center rounded-lg text-xs font-bold">
                                            {String(idx + 1).padStart(2, '0')}
                                        </span>
                                        <BookmarkIconBtn post={item} />
                                    </div>
                                    <h3 className="font-heading text-foreground group-hover:text-primary mt-3 text-lg font-bold transition-colors">
                                        {item.title}
                                    </h3>
                                    <p className="text-muted-foreground mt-2 line-clamp-2 text-sm leading-relaxed">
                                        {getLimitTextContent(item.description, 150)}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </Container>
                </section>
            )}

            {/* 7. COMMUNITY CTA SPLIT CARD */}
            <section className="py-12 lg:py-16">
                <Container className="max-w-7xl">
                    <div className="border-border bg-card grid overflow-hidden rounded-3xl border lg:grid-cols-12">
                        <div className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground p-7 sm:p-9 lg:col-span-7 lg:p-12">
                            <p className="text-gold text-[11px] font-semibold tracking-[0.22em] uppercase">
                                Tetap Terhubung
                            </p>
                            <h2 className="font-heading mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                                Dapatkan info kajian &amp; siaran langsung setiap pekan
                            </h2>
                            <p className="text-brand-deep-foreground/80 mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
                                Ikuti kanal resmi Kajian Islam Sangatta untuk menerima jadwal taklim,
                                notifikasi live radio, dan poster dakwah langsung di ponsel antum.
                            </p>
                        </div>
                        <div className="flex flex-col justify-center gap-3 p-7 sm:p-9 lg:col-span-5 lg:p-12">
                            <a
                                href="https://whatsapp.com/channel/0029Vb6el0O6WaKuf6lIDo32"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-between rounded-full px-6 py-3.5 text-sm font-semibold transition-colors"
                            >
                                <span>Gabung Channel WhatsApp</span>
                                <ArrowUpRight className="size-4" />
                            </a>
                            <a
                                href="https://t.me/kajianislamsangatta"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex items-center justify-between rounded-full border px-6 py-3.5 text-sm font-semibold transition-colors"
                            >
                                <span className="inline-flex items-center gap-2">
                                    <Send className="size-4" />
                                    Ikuti Channel Telegram
                                </span>
                                <ArrowUpRight className="size-4" />
                            </a>
                        </div>
                    </div>
                </Container>
            </section>
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout children={page} />;
