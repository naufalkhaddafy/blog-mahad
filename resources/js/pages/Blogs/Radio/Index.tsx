import { EqualizerBars } from '@/components/blog/EqualizerBars';
import { QuranPromoModal } from '@/components/blog/QuranPromoModal';
import { Container } from '@/components/Container';
import useRadio, { channelParams } from '@/hooks/useRadio';
import BlogLayout from '@/layouts/BlogLayout';
import { BreadcrumbItem } from '@/types';
// @ts-ignore
import { Head } from '@inertiajs/react';
import { ArrowUpRight, CheckCheck, Headphones, Play, Radio, Share2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Beranda', href: '/' },
    { title: 'Radio Online', href: '/radio-online' },
];

const Index = ({ channels: initialChannels }: { channels: channelParams[] }) => {
    const { setChannelPlay, channel: activeChannel, channelUpdates } = useRadio();
    const [copiedId, setCopiedId] = useState<number | null>(null);

    const channels = initialChannels.map((ch) => {
        const update = channelUpdates[ch.id];
        if (!update) return ch;
        return {
            ...ch,
            ...update,
            stats: {
                name: update.stats?.name ?? ch.stats?.name ?? '',
                listeners: update.stats?.listeners ?? ch.stats?.listeners ?? 0,
                description: update.stats?.description ?? ch.stats?.description ?? '',
            },
        };
    });

    const copyToClipboard = (channelId: number) => {
        if (typeof navigator === 'undefined') return;
        navigator.clipboard.writeText(window.location.href);
        setCopiedId(channelId);
        toast.success('Tautan radio disalin');
        setTimeout(() => setCopiedId(null), 2000);
    };

    const liveChannels = channels.filter((c) => c.status === 'live');
    const featuredChannel = liveChannels[0] || channels[0] || null;

    return (
        <>
            <QuranPromoModal />
            <Head title="Radio Islam Sangatta">
                <meta name="author" content="Kajian Islam Sangatta" />
                <meta name="robots" content="index, follow" />
                <meta
                    head-key="description"
                    name="description"
                    content="Kajian Islam Sangatta, Media belajar untuk memperdalam pemahaman tentang Al-Qur'an, Hadits, dan ajaran Islam sesuai dengan pemahaman Salaf! - kajianislamsangatta.com"
                />
            </Head>

            {/* Clean Editorial Header */}
            <section className="pt-8 pb-6 lg:pt-12">
                <Container className="max-w-6xl">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <div className="inline-flex items-center gap-2">
                                <span className="bg-gold inline-block h-1.5 w-1.5 rotate-45" />
                                <p className="text-gold-strong text-[11px] font-semibold tracking-[0.22em] uppercase">
                                    Radio Streaming
                                </p>
                            </div>
                            <h1 className="font-heading text-foreground mt-2 text-3xl font-bold tracking-tight lg:text-4xl">
                                Radio Islam Sangatta
                            </h1>
                            <p className="text-muted-foreground mt-2 text-sm lg:text-base">
                                Dengarkan siaran langsung kajian Islam ilmiah dari Sangatta dan
                                sekitarnya.
                            </p>
                        </div>

                        <div className="border-border bg-card inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold">
                            <span className="relative flex size-2.5" aria-hidden="true">
                                {channels.length > 0 && (
                                    <span
                                        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                                            liveChannels.length > 0 ? 'bg-gold' : 'bg-emerald-500'
                                        }`}
                                    />
                                )}
                                <span
                                    className={`relative inline-flex size-2.5 rounded-full ${
                                        liveChannels.length > 0
                                            ? 'bg-gold'
                                            : channels.length > 0
                                              ? 'bg-emerald-500'
                                              : 'bg-muted-foreground/50'
                                    }`}
                                />
                            </span>
                            <span>
                                {liveChannels.length > 0
                                    ? `${liveChannels.length} Channel Live`
                                    : `${channels.length} Channel Tersedia`}
                            </span>
                        </div>
                    </div>

                    {/* Featured Studio Spotlight */}
                    {featuredChannel && (
                        <div className="bg-brand-deep kis-arch-pattern text-brand-deep-foreground border-gold/40 mt-7 flex flex-col items-start justify-between gap-6 rounded-3xl border p-6 sm:flex-row sm:items-center sm:p-8">
                            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                                <img
                                    src={featuredChannel.image}
                                    alt={featuredChannel.name}
                                    className="border-gold/50 size-16 shrink-0 rounded-2xl border object-cover sm:size-20"
                                />
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        {featuredChannel.status === 'live' && (
                                            <span className="bg-gold text-gold-foreground rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase">
                                                Live Now
                                            </span>
                                        )}
                                        <span className="text-brand-deep-foreground/70 inline-flex items-center gap-1 text-xs">
                                            <Headphones className="text-gold size-3.5" />
                                            {featuredChannel.stats?.listeners ?? 0} pendengar
                                        </span>
                                    </div>
                                    <h2 className="font-heading mt-1.5 truncate text-xl font-bold sm:text-2xl">
                                        {featuredChannel.name}
                                    </h2>
                                    <p className="text-brand-deep-foreground/75 mt-1 line-clamp-2 text-xs sm:text-sm">
                                        {featuredChannel.stats?.description ||
                                            featuredChannel.description ||
                                            'Siaran kajian Islam ilmiah.'}
                                    </p>
                                </div>
                            </div>

                                <button
                                    type="button"
                                    onClick={() => setChannelPlay(featuredChannel)}
                                    className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-colors sm:w-auto"
                                >
                                    {activeChannel?.id === featuredChannel.id &&
                                    activeChannel?.type !== 'recording' ? (
                                        <>
                                            <EqualizerBars playing className="h-3.5" />
                                            <span>Sedang Diputar</span>
                                        </>
                                    ) : (
                                        <>
                                            <Play className="size-4 fill-current" />
                                            <span>Putar Siaran</span>
                                        </>
                                    )}
                                </button>
                        </div>
                    )}
                </Container>
            </section>

            {/* All Channels Grid */}
            <section className="pt-4 pb-16">
                <Container className="max-w-6xl">
                    {channels.length > 0 ? (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {channels.map((ch) => {
                                const isLive = ch.status === 'live';
                                const isPlaying =
                                    activeChannel?.id === ch.id && activeChannel?.type !== 'recording';

                                return (
                                    <article
                                        key={ch.id}
                                        className={`flex h-full flex-col rounded-2xl border p-5 transition-all duration-150 ${
                                            isPlaying
                                                ? 'border-gold bg-card ring-gold/25 ring-1'
                                                : 'border-border bg-card hover:border-primary/45 hover:shadow-sm'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3.5">
                                            <img
                                                src={ch.image}
                                                className="border-border size-14 shrink-0 rounded-xl border object-cover"
                                                alt={ch.name}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <h3 className="font-heading text-foreground line-clamp-1 text-base font-bold">
                                                        {ch.name}
                                                    </h3>
                                                    {isLive && (
                                                        <span className="bg-gold text-gold-foreground rounded-full px-2 py-0.5 text-[10px] font-bold uppercase">
                                                            Live
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-muted-foreground mt-1 inline-flex items-center gap-1 text-xs">
                                                    <Headphones className="text-primary size-3.5" />
                                                    <span>{ch.stats?.listeners ?? 0} pendengar</span>
                                                </p>
                                            </div>
                                        </div>

                                        <p className="text-muted-foreground mt-4 line-clamp-2 flex-1 text-sm leading-relaxed">
                                            {ch.stats?.description ||
                                                ch.description ||
                                                'Siaran kajian Islam ilmiah.'}
                                        </p>

                                        <div className="border-border/70 mt-5 flex items-center justify-between gap-2 border-t pt-4">
                                            <button
                                                type="button"
                                                onClick={() => setChannelPlay(ch)}
                                                className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                                                    isPlaying
                                                        ? 'bg-gold text-gold-foreground'
                                                        : 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                }`}
                                            >
                                                {isPlaying ? (
                                                    <>
                                                        <EqualizerBars playing className="h-3" />
                                                        <span>Diputar</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Play className="size-3.5 fill-current" />
                                                        <span>Putar</span>
                                                    </>
                                                )}
                                            </button>

                                            <button
                                                type="button"
                                                aria-label={`Bagikan ${ch.name}`}
                                                onClick={() => copyToClipboard(ch.id)}
                                                className="text-muted-foreground hover:bg-secondary hover:text-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors"
                                            >
                                                {copiedId === ch.id ? (
                                                    <>
                                                        <CheckCheck className="text-primary size-4" />
                                                        <span className="text-primary">Tersalin</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Share2 className="size-4" />
                                                        <span>Bagikan</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="border-border bg-card rounded-2xl border border-dashed py-14 text-center">
                            <Radio className="text-muted-foreground/60 mx-auto size-10" />
                            <p className="text-muted-foreground mt-3 text-sm">
                                Belum ada channel radio yang tersedia saat ini.
                            </p>
                        </div>
                    )}

                    {/* WhatsApp Notification Banner */}
                    <div className="border-border bg-card mt-10 flex flex-col items-start justify-between gap-5 rounded-3xl border p-6 sm:flex-row sm:items-center sm:p-8">
                        <div>
                            <p className="text-gold-strong text-[11px] font-semibold tracking-[0.2em] uppercase">
                                Notifikasi Siaran
                            </p>
                            <h2 className="font-heading text-foreground mt-1 text-xl font-bold lg:text-2xl">
                                Dapatkan info setiap siaran langsung dimulai
                            </h2>
                        </div>
                        <a
                            href="https://whatsapp.com/channel/0029Vb6el0O6WaKuf6lIDo32"
                            target="_blank"
                            rel="noreferrer"
                            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors"
                        >
                            Gabung Channel WhatsApp <ArrowUpRight className="size-4" />
                        </a>
                    </div>
                </Container>
            </section>
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout breadcrumbs={breadcrumbs} children={page} />;
