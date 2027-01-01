import useRadio from '@/hooks/useRadio';
// @ts-ignore
import { Link } from '@inertiajs/react';
import { ChevronRight, Headphones, Mic, Play, Radio } from 'lucide-react';
import React from 'react';
import { Autoplay } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

interface RadioWidgetProps {
    liveChannels: any[];
    recordings: any[];
}

export const RadioWidget: React.FC<RadioWidgetProps> = ({ liveChannels, recordings }) => {
    const { setChannelPlay, setPlaylist } = useRadio();

    const buildRecordingPlaylist = () =>
        recordings.map((rec: any) => ({
            id: rec.id,
            name: rec.title,
            file_path: rec.file_path,
            description: rec.channel ? `Dari Channel: ${rec.channel.name}` : 'Audio Kajian',
            image: '/assets/logo-kis-new.png',
            type: 'recording' as const,
            stats: {
                name: rec.title,
                listeners: 0,
                description: new Intl.DateTimeFormat('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                }).format(new Date(rec.created_at || new Date())),
            },
        }));

    const handlePlayLive = (liveChannel: any) => {
        setChannelPlay({
            id: liveChannel.id,
            name: liveChannel.name,
            url: liveChannel.url,
            description: liveChannel.description,
            status: 'live',
            image: liveChannel.image,
            type: 'live',
            stats: {
                name: liveChannel.servertitle || '',
                listeners: liveChannel.currentlisteners || 0,
                description: liveChannel.songtitle || liveChannel.description,
            },
        });
    };

    const handlePlayRecording = (recording: any) => {
        const playlist = buildRecordingPlaylist();
        const index = playlist.findIndex((r: any) => r.id === recording.id);
        setPlaylist(playlist, index >= 0 ? index : 0);
    };

    const hasLive = liveChannels && liveChannels.length > 0;
    const hasRecordings = recordings && recordings.length > 0;

    if (!hasLive && !hasRecordings) return null;

    return (
        <div className="space-y-3">
            {/* Live Channel Strip (only when live) */}
            {hasLive && (
                <div className="grid gap-3 md:grid-cols-2">
                    {liveChannels.slice(0, 2).map((ch) => (
                        <div
                            key={ch.id}
                            className="border-gold/50 bg-brand-deep text-brand-deep-foreground flex items-center gap-3 rounded-lg border px-4 py-3 shadow-sm"
                        >
                            <button
                                type="button"
                                aria-label={`Putar siaran langsung ${ch.name}`}
                                onClick={() => handlePlayLive(ch)}
                                className="bg-gold text-gold-foreground hover:bg-gold/90 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                            >
                                <Play className="ml-0.5 size-4 fill-current" />
                            </button>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <span className="bg-gold text-gold-foreground inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[9px] leading-none font-bold uppercase">
                                        <Radio className="size-2.5" />
                                        Live
                                    </span>
                                    <span className="text-brand-deep-foreground/75 truncate text-xs font-medium">
                                        {ch.name}
                                    </span>
                                    {typeof ch.currentlisteners === 'number' && (
                                        <span className="text-brand-deep-foreground/60 ml-auto hidden items-center gap-1 text-[11px] sm:inline-flex">
                                            <Headphones className="size-3" />
                                            {ch.currentlisteners}
                                        </span>
                                    )}
                                </div>
                                <p className="font-heading mt-1 truncate text-sm font-semibold">
                                    {ch.songtitle || ch.description || 'Siaran Kajian Islam Ilmiah'}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Audio Kajian Ticker */}
            {hasRecordings && (
                <div className="border-border bg-card flex h-16 w-full items-stretch overflow-hidden rounded-lg border">
                    {/* Label */}
                    <div className="bg-brand-deep text-brand-deep-foreground flex w-24 shrink-0 flex-col items-center justify-center gap-1 px-2 text-center sm:w-36 sm:flex-row sm:gap-2.5 sm:px-4">
                        <span className="bg-gold/20 text-gold flex size-7 shrink-0 items-center justify-center rounded-md">
                            <Mic className="size-3.5" />
                        </span>
                        <span className="text-[10px] leading-tight font-bold tracking-wider uppercase sm:text-left sm:text-[11px]">
                            Audio
                            <span className="block sm:inline"> Terbaru</span>
                        </span>
                    </div>

                    {/* Vertical Ticker */}
                    <div className="relative min-w-0 flex-1">
                        <Swiper
                            direction="vertical"
                            slidesPerView={1}
                            spaceBetween={0}
                            loop={recordings.length > 1}
                            autoplay={
                                recordings.length > 1
                                    ? { delay: 3800, disableOnInteraction: false }
                                    : false
                            }
                            modules={[Autoplay]}
                            className="h-full w-full"
                        >
                            {recordings.map((rec, idx) => (
                                <SwiperSlide key={`rec-${rec.id ?? idx}`}>
                                    <button
                                        type="button"
                                        onClick={() => handlePlayRecording(rec)}
                                        className="group hover:bg-secondary/60 flex h-full w-full cursor-pointer items-center gap-3 px-3 text-left transition-colors duration-150 sm:px-4"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p
                                                className="font-heading text-foreground group-hover:text-primary truncate text-xs font-semibold sm:text-sm"
                                                title={rec.title}
                                            >
                                                {rec.title}
                                            </p>
                                            <p className="text-muted-foreground mt-0.5 truncate text-[11px]">
                                                {new Intl.DateTimeFormat('id-ID', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                }).format(new Date(rec.created_at || new Date()))}
                                                {rec.channel?.name && (
                                                    <span> · {rec.channel.name}</span>
                                                )}
                                            </p>
                                        </div>
                                        <span className="bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-150 sm:size-9">
                                            <Play className="ml-0.5 size-3.5 fill-current" />
                                        </span>
                                    </button>
                                </SwiperSlide>
                            ))}
                        </Swiper>
                    </div>

                    {/* All Audio Link */}
                    <Link
                        href="/audio"
                        className="border-border bg-secondary/60 text-foreground hover:bg-secondary hover:text-primary flex shrink-0 items-center gap-1 border-l px-3 text-xs font-semibold transition-colors sm:px-4"
                    >
                        <span className="hidden sm:inline">Semua</span>
                        <ChevronRight className="size-4" />
                    </Link>
                </div>
            )}
        </div>
    );
};
