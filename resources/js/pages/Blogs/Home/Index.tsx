import { CardGrid } from '@/components/blog/CardGrid';
import { CardList } from '@/components/blog/CardList';
import { CardNoImage } from '@/components/blog/CardNoImage';
import { EmptyPost } from '@/components/blog/EmptyPost';
import {
    SkeletonCardGrid,
    SkeletonCardList,
    SkeletonCardNoImage,
    SkeletonPoster,
} from '@/components/blog/SkeletonCards';
import { Container } from '@/components/Container';
import { Button } from '@/components/ui/button';
import BlogLayout from '@/layouts/BlogLayout';
import { BannerProps } from '@/pages/Banner/Index';
import { PostProps } from '@/pages/Posts/Partials/Type';
import { QuranPromoModal } from '@/components/blog/QuranPromoModal';
// @ts-ignore
import { Head, Link } from '@inertiajs/react';
import { CalendarDays, ChevronRight, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Banner } from './Partials/Banner';
import { RadioWidget } from '@/components/blog/RadioWidget';

interface IndexProps {
    posts: PostProps[];
    jadwalKajian: PostProps[];
    qna: PostProps[];
    poster: PostProps[];
    banner: BannerProps[];
    liveChannels: any[];
    recordings: any[];
}

const SectionHeading = ({
    kicker,
    title,
    className = '',
}: {
    kicker: string;
    title: string;
    className?: string;
}) => (
    <div className={className}>
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
            {kicker}
        </p>
        <h2 className="font-heading mt-1 text-2xl font-bold text-foreground">{title}</h2>
    </div>
);

const Index = ({ posts, jadwalKajian, qna, poster, banner, liveChannels = [], recordings = [] }: IndexProps) => {
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setIsLoading(false), 800);
        return () => clearTimeout(timer);
    }, []);

    return (
        <>
            <Head title="Beranda">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link
                    href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600"
                    rel="stylesheet"
                />
                <meta name="author" content="Kajian Islam Sangatta"></meta>
                <meta name="robots" content="index, follow"></meta>
                <meta
                    name="description"
                    content="Kajian Islam Sangatta, Kajian Islam Ilmiah, Belajar Islam, Al Quran, Hadits, Sesuai dengan Pemahaman Salaf"
                ></meta>
            </Head>
            <h1 className="sr-only">Kajian Islam Sangatta - kajianislamsangatta.com</h1>
            {banner.length > 0 && <Banner bannerData={banner} />}

            {/* Al-Quran Promo Modal */}
            <QuranPromoModal />

            {/* Jadwal Kajian — strip penuh */}
            <section className="border-y border-border bg-card">
                <Container>
                    <div className="py-10 lg:py-12">
                        <div className="flex items-center justify-between">
                            <SectionHeading kicker="Agenda" title="Jadwal Kajian" />
                            <Button className="bg-primary text-primary-foreground" asChild>
                                <Link
                                    href={route('blog.list', {
                                        category: 'info-taklim',
                                    })}
                                >
                                    Lihat Lainnya <Send />
                                </Link>
                            </Button>
                        </div>
                        <div className="mt-4 grid gap-x-8 md:grid-cols-2">
                            {isLoading
                                ? Array.from({ length: 4 }).map((_, i) => (
                                      <SkeletonCardList key={i} />
                                  ))
                                : jadwalKajian.map((item) => (
                                      <Link
                                          key={item.slug}
                                          href={route('blog.show', {
                                              post: item.slug,
                                          })}
                                          className="group flex items-start justify-between gap-4 border-b border-border py-4 transition-colors duration-150 last:border-b-0 hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                      >
                                          <div>
                                              <span className="inline-block rounded-sm bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold">
                                                  {item.category?.name || 'Info Kajian'}
                                              </span>
                                              <h3 className="font-heading mt-1.5 font-semibold text-foreground">
                                                  {item.title}
                                              </h3>
                                              <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                                                  <CalendarDays className="size-4" />
                                                  {item.created_at}
                                              </p>
                                          </div>
                                          <ChevronRight className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-1" />
                                      </Link>
                                  ))}
                        </div>
                        {!isLoading && jadwalKajian.length === 0 && (
                            <EmptyPost className="mt-4">
                                Afwan jadwal kajian belum tersedia
                            </EmptyPost>
                        )}
                    </div>
                </Container>
            </section>
            {/* Jadwal Kajian End */}

            {/* Radio & Podcast Widget */}
            <Container className="pt-6 lg:pt-8">
                <RadioWidget liveChannels={liveChannels} recordings={recordings} />
            </Container>

            {/* Top Rencent */}
            <Container>
                <div className="pb-10 pt-6 lg:pb-15 lg:pt-8">
                    <div className="flex items-center justify-between">
                        <SectionHeading kicker="Artikel" title="Artikel Terbaru" />
                        <Button className="bg-primary text-primary-foreground" asChild>
                            <Link
                                href={route('blog.list', {
                                    category: 'artikel',
                                })}
                            >
                                Lihat Lainnya <Send />
                            </Link>
                        </Button>
                    </div>
                    <div className="py-10">
                        <div className="grid grid-cols-5 place-items-center gap-4 lg:grid-flow-col">
                            {isLoading ? (
                                <>
                                    <div className="col-span-5 row-span-3 h-full w-full lg:col-span-2">
                                        <SkeletonCardGrid />
                                    </div>
                                    {Array.from({ length: 3 }).map((_, i) => (
                                        <div key={i} className="col-span-5 w-full max-w-3xl xl:w-3xl">
                                            <SkeletonCardList />
                                        </div>
                                    ))}
                                </>
                            ) : posts.length > 0 ? (
                                posts.map((dataPost: PostProps, index: number) => {
                                    if (index + 1 == 1) {
                                        return (
                                            <div
                                                key={index}
                                                className="col-span-5 row-span-3 h-full w-full lg:col-span-2"
                                            >
                                                <Link
                                                    href={route('blog.show', {
                                                        post: dataPost.slug,
                                                    })}
                                                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                                >
                                                    <CardGrid dataPost={dataPost} />
                                                </Link>
                                            </div>
                                        );
                                    } else {
                                        return (
                                            <div
                                                key={index}
                                                className="col-span-5 w-full max-w-3xl xl:w-3xl"
                                            >
                                                <Link
                                                    href={route('blog.show', {
                                                        post: dataPost.slug,
                                                    })}
                                                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                                >
                                                    <CardList dataPost={dataPost} />
                                                </Link>
                                            </div>
                                        );
                                    }
                                })
                            ) : (
                                <EmptyPost>Afwan artikel belum tersedia</EmptyPost>
                            )}
                        </div>
                    </div>
                </div>
            </Container>
            {/* Top Rencent End*/}

            {/* Poster */}
            <section className="py-10 lg:py-15">
                <Container>
                    <SectionHeading
                        kicker="Dakwah"
                        title="Galeri Poster Dakwah"
                        className="text-center"
                    />
                    <div className="pt-8">
                        {isLoading ? (
                            <SkeletonPoster />
                        ) : poster.length > 0 ? (
                            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                                {poster.map((dataPoster) => (
                                    <Link
                                        key={dataPoster.slug}
                                        href={route('blog.show', {
                                            post: dataPoster.slug,
                                        })}
                                        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                    >
                                        <div className="overflow-hidden rounded-lg border border-border bg-card transition-shadow duration-150 hover:shadow-sm">
                                            <img
                                                src={dataPoster.imageSrc}
                                                alt={dataPoster.title}
                                                loading="lazy"
                                                className="aspect-square w-full object-cover"
                                            />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <EmptyPost>Afwan poster belum tersedia</EmptyPost>
                        )}
                    </div>
                </Container>
            </section>
            {/* Poster End */}

            {/* Question */}
            <section className="pb-15">
                <Container>
                    <SectionHeading kicker="Tanya Jawab" title="Problematika Ummat" />
                    <div className="grid gap-4 py-10 lg:grid-cols-2">
                        {isLoading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <SkeletonCardNoImage key={i} />
                            ))
                        ) : qna.length > 0 ? (
                            qna.map((qna) => (
                                <Link
                                    key={qna.slug}
                                    href={route('blog.show', {
                                        post: qna.slug,
                                    })}
                                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                >
                                    <CardNoImage dataPost={qna} />
                                </Link>
                            ))
                        ) : (
                            <EmptyPost>Afwan postingan belum tersedia</EmptyPost>
                        )}
                    </div>
                    <div className="w-full pb-10 text-center">
                        <Button className="bg-primary text-primary-foreground" asChild>
                            <Link
                                href={route('blog.list', {
                                    category: 'tanya-jawab',
                                })}
                            >
                                Lihat Lainnya <Send />
                            </Link>
                        </Button>
                    </div>
                    <div className="flex w-full flex-col gap-5 rounded-lg bg-primary px-6 py-8 text-primary-foreground sm:flex-row sm:items-center sm:justify-between lg:px-10 lg:py-12">
                        <h3 className="font-heading text-xl font-bold lg:text-2xl">
                            Ada hal yang ingin ditanyakan?
                        </h3>
                        <Button className="cursor-pointer border-2 border-primary-foreground bg-transparent font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-foreground hover:text-primary">
                            Tanya Asatidz
                        </Button>
                    </div>
                </Container>
            </section>
            {/* Question End*/}
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout children={page} />;
