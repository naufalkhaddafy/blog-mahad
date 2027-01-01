import useRadio from '@/hooks/useRadio';
import { globalAudio } from '@/lib/globalAudio';
// @ts-ignore
import { router } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronUp,
    Download,
    Pause,
    Play,
    RefreshCw,
    SkipBack,
    SkipForward,
    Square,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Container } from '../Container';
import { EqualizerBars } from './EqualizerBars';

export const RadioPlay = () => {
    const {
        channel,
        setChannelPlay,
        playNext,
        playPrev,
        hasNext,
        hasPrev,
        playlist,
        currentIndex,
        setPlaylist,
    } = useRadio();
    const [pause, setPause] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState(false);
    const [showPlaylist, setShowPlaylist] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [playbackRate, setPlaybackRate] = useState(1);
    const isSeekingRef = useRef(false);

    const formatTime = (time: number) => {
        if (isNaN(time) || !isFinite(time)) return '00:00';
        const h = Math.floor(time / 3600);
        const m = Math.floor((time % 3600) / 60)
            .toString()
            .padStart(2, '0');
        const s = Math.floor(time % 60)
            .toString()
            .padStart(2, '0');
        return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
    };

    const audio = globalAudio.audio;

    useEffect(() => {
        const handlePlay = () => setPause(false);
        const handlePlaying = () => {
            setIsLoading(false);
            setPause(false);
        };
        const handlePause = () => setPause(true);
        const handleWaiting = () => setIsLoading(true);
        const handleCanPlay = () => setIsLoading(false);
        const handleError = () => setErrors(true);
        const handleEnded = () => {
            if (hasNext) playNext();
        };
        const handleTimeUpdate = () => {
            if (!isSeekingRef.current) {
                setCurrentTime(audio.currentTime);
            }
        };
        const handleLoadedMetadata = () => {
            setDuration(audio.duration === Infinity ? 0 : audio.duration);
            audio.playbackRate = playbackRate;
        };

        audio.addEventListener('play', handlePlay);
        audio.addEventListener('playing', handlePlaying);
        audio.addEventListener('pause', handlePause);
        audio.addEventListener('waiting', handleWaiting);
        audio.addEventListener('canplaythrough', handleCanPlay);
        audio.addEventListener('error', handleError);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('loadedmetadata', handleLoadedMetadata);

        setPause(audio.paused);
        setIsLoading(false);
        setErrors(false);
        if (!isNaN(audio.duration) && audio.duration !== Infinity) {
            setDuration(audio.duration);
        }
        setCurrentTime(audio.currentTime || 0);

        return () => {
            audio.removeEventListener('play', handlePlay);
            audio.removeEventListener('playing', handlePlaying);
            audio.removeEventListener('pause', handlePause);
            audio.removeEventListener('waiting', handleWaiting);
            audio.removeEventListener('canplaythrough', handleCanPlay);
            audio.removeEventListener('error', handleError);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
    }, [audio, hasNext, playNext, channel, playbackRate]);

    const togglePlayPause = () => {
        if (audio.paused) {
            audio.play().catch((e) => console.error(e));
        } else {
            audio.pause();
        }
    };

    const handleStop = () => {
        setChannelPlay();
        setShowPlaylist(false);
    };

    const handleRetry = () => {
        setErrors(false);
        setIsLoading(true);
        audio.load();
        audio.play().catch((e) => console.error(e));
    };

    const handleSpeedChange = () => {
        const speeds = [1, 1.25, 1.5, 2];
        const idx = speeds.indexOf(playbackRate);
        const nextSpeed = speeds[(idx + 1) % speeds.length];
        setPlaybackRate(nextSpeed);
        audio.playbackRate = nextSpeed;
    };

    const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const time = Number(e.target.value);
        try {
            audio.currentTime = time;
        } catch (err) {
            console.error('Seek failed:', err);
        }
        setCurrentTime(time);
    };

    const handleSeekCommit = () => {
        setTimeout(() => {
            isSeekingRef.current = false;
        }, 150);
    };

    const isActive = Boolean(channel.url || channel.file_path);
    if (!isActive) return null;

    const activeTitle =
        channel.type === 'recording'
            ? channel.name
            : channel.stats?.description || channel.description || channel.name;

    return (
        <div className="bg-brand-deep border-gold/50 text-brand-deep-foreground relative border-t shadow-lg">
            {/* Playlist Drawer */}
            {channel.type === 'recording' && playlist.length > 1 && showPlaylist && (
                <div className="border-brand-deep-foreground/15 bg-[#042415] border-b">
                    <Container className="max-w-3xl py-3">
                        <div className="mb-2.5 flex items-center justify-between">
                            <p className="text-gold text-xs font-semibold tracking-wider uppercase">
                                Daftar Audio ({playlist.length})
                            </p>
                            <button
                                type="button"
                                aria-label="Tutup daftar audio"
                                onClick={() => setShowPlaylist(false)}
                                className="text-brand-deep-foreground/70 hover:bg-brand-deep-foreground/10 hover:text-brand-deep-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors"
                            >
                                <ChevronDown className="size-4" />
                            </button>
                        </div>

                        <div className="custom-scrollbar max-h-56 space-y-1.5 overflow-y-auto pr-1">
                            {playlist.slice(0, 12).map((item, idx) => {
                                const isCurrent = idx === currentIndex;
                                return (
                                    <div
                                        key={`${item.id}-${idx}`}
                                        className={`flex items-center gap-2 rounded-md border px-2.5 py-2 transition-colors ${
                                            isCurrent
                                                ? 'border-gold/60 bg-brand-deep-foreground/10 text-brand-deep-foreground'
                                                : 'border-transparent text-brand-deep-foreground/75 hover:bg-brand-deep-foreground/5'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setPlaylist(playlist, idx)}
                                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                                        >
                                            <span
                                                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                                    isCurrent
                                                        ? 'bg-gold text-gold-foreground'
                                                        : 'bg-brand-deep-foreground/10 text-brand-deep-foreground/70'
                                                }`}
                                            >
                                                {isCurrent ? (
                                                    <Play className="ml-0.5 size-3 fill-current" />
                                                ) : (
                                                    idx + 1
                                                )}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className={`truncate text-sm ${
                                                        isCurrent
                                                            ? 'text-brand-deep-foreground font-semibold'
                                                            : 'font-medium'
                                                    }`}
                                                >
                                                    {item.name}
                                                </p>
                                                <p className="text-brand-deep-foreground/55 truncate text-xs">
                                                    {item.stats?.description}
                                                </p>
                                            </div>
                                        </button>

                                        <a
                                            href={`/storage/${item.file_path}?v=${item.updated_at ? new Date(item.updated_at).getTime() : Date.now()}`}
                                            download={`${item.name}.mp3`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Unduh ${item.name}`}
                                            className="text-brand-deep-foreground/70 hover:bg-gold hover:text-gold-foreground inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
                                        >
                                            <Download className="size-3.5" />
                                        </a>
                                    </div>
                                );
                            })}

                            {playlist.length > 12 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowPlaylist(false);
                                        router.visit('/audio');
                                    }}
                                    className="border-brand-deep-foreground/20 text-gold hover:bg-brand-deep-foreground/5 mt-2 w-full cursor-pointer rounded-md border border-dashed py-2.5 text-xs font-semibold transition-colors"
                                >
                                    Lihat Semua Audio Kajian ({playlist.length})
                                </button>
                            )}
                        </div>
                    </Container>
                </div>
            )}

            {/* Main Bar */}
            <Container className="max-w-3xl py-2.5 sm:py-3">
                {errors ? (
                    <div className="flex flex-col items-center justify-between gap-2.5 sm:flex-row">
                        <p className="text-center text-xs font-medium text-red-200 sm:text-left sm:text-sm">
                            Afwan, audio tidak dapat diputar saat ini.
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleRetry}
                                className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
                            >
                                <RefreshCw className="size-3.5" />
                                Coba Lagi
                            </button>
                            <button
                                type="button"
                                aria-label="Tutup pemutar"
                                onClick={handleStop}
                                className="bg-brand-deep-foreground/10 hover:bg-brand-deep-foreground/20 inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center justify-between gap-3">
                            {/* Info */}
                            <button
                                type="button"
                                onClick={() =>
                                    channel.type === 'recording'
                                        ? router.visit('/audio')
                                        : router.visit('/radio-online')
                                }
                                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                            >
                                {channel.type === 'recording' ? (
                                    <div className="border-gold/50 flex size-10 shrink-0 items-center justify-center rounded-md border bg-white p-0.5 sm:size-11">
                                        <img
                                            src="/assets/logo-kis-new.png"
                                            alt="KIS"
                                            className="h-full w-full object-contain"
                                        />
                                    </div>
                                ) : channel.image ? (
                                    <img
                                        src={channel.image}
                                        alt={channel.name}
                                        className="border-gold/40 size-10 shrink-0 rounded-md border object-cover sm:size-11"
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="bg-gold/20 text-gold flex size-10 shrink-0 items-center justify-center rounded-md sm:size-11">
                                        <Play className="size-4 fill-current" />
                                    </div>
                                )}

                                <div className="min-w-0 flex-1 overflow-hidden">
                                    <div className="flex items-center gap-2 text-[11px]">
                                        <EqualizerBars
                                            playing={!pause && !isLoading}
                                            className="text-gold h-3 shrink-0"
                                        />
                                        {channel.status === 'live' ? (
                                            <>
                                                <span className="bg-gold text-gold-foreground shrink-0 rounded-sm px-1.5 py-0.5 text-[9px] leading-none font-bold uppercase">
                                                    Live
                                                </span>
                                                <span className="text-brand-deep-foreground/75 truncate font-medium">
                                                    {channel.name}
                                                </span>
                                            </>
                                        ) : channel.type === 'recording' ? (
                                            <>
                                                <span className="bg-gold text-gold-foreground shrink-0 rounded-sm px-1.5 py-0.5 text-[9px] leading-none font-bold uppercase">
                                                    Audio
                                                </span>
                                                <span className="text-brand-deep-foreground/70 truncate">
                                                    {channel.stats?.description}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="text-brand-deep-foreground/75 truncate">
                                                {channel.name}
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 overflow-hidden">
                                        <p
                                            className={`text-brand-deep-foreground text-sm font-semibold ${
                                                activeTitle && activeTitle.length > 36
                                                    ? 'kis-ticker'
                                                    : 'truncate'
                                            }`}
                                        >
                                            {activeTitle}
                                        </p>
                                    </div>
                                </div>
                            </button>

                            {/* Controls */}
                            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                                {isLoading ? (
                                    <div className="px-2">
                                        <div className="border-brand-deep-foreground/25 border-t-gold size-6 animate-spin rounded-full border-2" />
                                    </div>
                                ) : (
                                    <>
                                        {channel.type === 'recording' && playlist.length > 1 && (
                                            <button
                                                type="button"
                                                aria-label={
                                                    showPlaylist
                                                        ? 'Sembunyikan daftar audio'
                                                        : 'Tampilkan daftar audio'
                                                }
                                                onClick={() => setShowPlaylist(!showPlaylist)}
                                                className="bg-brand-deep-foreground/10 text-brand-deep-foreground hover:bg-brand-deep-foreground/20 hidden size-8 cursor-pointer items-center justify-center rounded-full transition-colors sm:inline-flex"
                                            >
                                                {showPlaylist ? (
                                                    <ChevronDown className="size-4" />
                                                ) : (
                                                    <ChevronUp className="size-4" />
                                                )}
                                            </button>
                                        )}
                                        {channel.type === 'recording' && (
                                            <button
                                                type="button"
                                                aria-label="Audio sebelumnya"
                                                onClick={playPrev}
                                                disabled={!hasPrev}
                                                className="bg-brand-deep-foreground/10 hover:bg-brand-deep-foreground/20 inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                                            >
                                                <SkipBack className="size-3.5 fill-current" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            aria-label={pause ? 'Putar' : 'Jeda'}
                                            onClick={togglePlayPause}
                                            className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors"
                                        >
                                            {pause ? (
                                                <Play className="ml-0.5 size-4 fill-current" />
                                            ) : (
                                                <Pause className="size-4 fill-current" />
                                            )}
                                        </button>
                                        {channel.type === 'recording' && (
                                            <button
                                                type="button"
                                                aria-label="Audio berikutnya"
                                                onClick={playNext}
                                                disabled={!hasNext}
                                                className="bg-brand-deep-foreground/10 hover:bg-brand-deep-foreground/20 inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                                            >
                                                <SkipForward className="size-3.5 fill-current" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            aria-label="Hentikan pemutar"
                                            onClick={handleStop}
                                            className="bg-brand-deep-foreground/10 hover:bg-brand-deep-foreground/20 inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors"
                                        >
                                            <Square className="size-3.5 fill-current" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Recording Progress */}
                        {channel.type === 'recording' && (
                            <div className="mt-2.5 flex items-center gap-2.5">
                                <span className="text-brand-deep-foreground/75 w-10 text-right font-mono text-[10px]">
                                    {formatTime(currentTime)}
                                </span>
                                <input
                                    type="range"
                                    aria-label="Posisi audio"
                                    min={0}
                                    max={duration || 0}
                                    step="any"
                                    value={currentTime}
                                    onMouseDown={() => {
                                        isSeekingRef.current = true;
                                    }}
                                    onTouchStart={() => {
                                        isSeekingRef.current = true;
                                    }}
                                    onChange={handleSeekChange}
                                    onMouseUp={handleSeekCommit}
                                    onTouchEnd={handleSeekCommit}
                                    className="bg-brand-deep-foreground/20 accent-gold h-1.5 flex-1 cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent-gold)]"
                                />
                                <span className="text-brand-deep-foreground/75 w-10 font-mono text-[10px]">
                                    {formatTime(duration)}
                                </span>
                                <button
                                    type="button"
                                    aria-label="Ubah kecepatan putar"
                                    onClick={handleSpeedChange}
                                    className="border-brand-deep-foreground/25 hover:border-gold hover:text-gold w-11 cursor-pointer rounded-md border px-1.5 py-0.5 text-center text-[10px] font-bold transition-colors"
                                >
                                    {playbackRate}x
                                </button>
                                {playlist.length > 1 && (
                                    <button
                                        type="button"
                                        aria-label="Daftar audio"
                                        onClick={() => setShowPlaylist(!showPlaylist)}
                                        className="border-brand-deep-foreground/25 hover:border-gold hover:text-gold inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors sm:hidden"
                                    >
                                        {showPlaylist ? (
                                            <ChevronDown className="size-3" />
                                        ) : (
                                            <ChevronUp className="size-3" />
                                        )}
                                        List
                                    </button>
                                )}
                            </div>
                        )}
                    </>
                )}
            </Container>
        </div>
    );
};
