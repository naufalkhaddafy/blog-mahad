import useRadio from '@/hooks/useRadio';
import { globalAudio } from '@/lib/globalAudio';
import { router } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronUp,
    Download,
    Moon,
    Pause,
    Play,
    RefreshCw,
    RotateCcw,
    SkipBack,
    SkipForward,
    Square,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Container } from '../Container';
import { EqualizerBars } from './EqualizerBars';

const PROGRESS_STORAGE_KEY = 'kis:audio-progress:v1';
const MAX_SAVED_PROGRESS = 30;
const SLEEP_OPTIONS = [15, 30, 45, 60] as const;

type SavedProgressMap = Record<string, { time: number; duration: number; updatedAt: number }>;

function readSavedProgress(): SavedProgressMap {
    if (typeof window === 'undefined') return {};
    try {
        const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function writeSavedProgress(id: number, time: number, duration: number) {
    if (typeof window === 'undefined' || !id) return;
    try {
        const map = readSavedProgress();
        if (time <= 10 || (duration > 0 && time >= duration - 10)) {
            delete map[String(id)];
        } else {
            map[String(id)] = { time, duration, updatedAt: Date.now() };
            const keys = Object.keys(map);
            if (keys.length > MAX_SAVED_PROGRESS) {
                keys.sort((a, b) => (map[a]?.updatedAt || 0) - (map[b]?.updatedAt || 0))
                    .slice(0, keys.length - MAX_SAVED_PROGRESS)
                    .forEach((k) => delete map[k]);
            }
        }
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
    } catch {
        // ignore storage quota/privacy errors
    }
}

function removeSavedProgress(id: number) {
    if (typeof window === 'undefined' || !id) return;
    try {
        const map = readSavedProgress();
        if (String(id) in map) {
            delete map[String(id)];
            localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
        }
    } catch {
        // ignore
    }
}

function formatCountdown(seconds: number): string {
    const clamped = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(clamped / 60);
    const s = String(clamped % 60).padStart(2, '0');
    return `${m}:${s}`;
}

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
    const [resumePrompt, setResumePrompt] = useState<{ id: number; time: number } | null>(null);
    const [showSleepMenu, setShowSleepMenu] = useState(false);
    const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
    const [sleepEndOfTrack, setSleepEndOfTrack] = useState(false);
    const [sleepRemaining, setSleepRemaining] = useState(0);
    const isSeekingRef = useRef(false);
    const lastSavedAtRef = useRef(0);
    const sleepEndOfTrackRef = useRef(false);
    const sleepMenuRef = useRef<HTMLDivElement | null>(null);
    const channelRef = useRef(channel);

    useEffect(() => {
        channelRef.current = channel;
    }, [channel]);

    useEffect(() => {
        sleepEndOfTrackRef.current = sleepEndOfTrack;
    }, [sleepEndOfTrack]);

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

    // Check saved resume position whenever the active recording changes
    useEffect(() => {
        if (channel.type !== 'recording' || !channel.id) {
            setResumePrompt(null);
            return;
        }
        const saved = readSavedProgress()[String(channel.id)];
        if (saved && saved.time > 10) {
            const valid = !saved.duration || saved.time < saved.duration - 15;
            if (valid && audio.currentTime < 8) {
                setResumePrompt({ id: channel.id, time: saved.time });
                return;
            }
        }
        setResumePrompt(null);
    }, [channel.id, channel.type, audio]);

    // Close sleep menu on outside click
    useEffect(() => {
        if (!showSleepMenu) return;
        const onClick = (e: MouseEvent) => {
            if (sleepMenuRef.current && !sleepMenuRef.current.contains(e.target as Node)) {
                setShowSleepMenu(false);
            }
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, [showSleepMenu]);

    // Sleep timer countdown
    useEffect(() => {
        if (!sleepEndsAt) {
            setSleepRemaining(0);
            return;
        }

        const tick = () => {
            const remaining = (sleepEndsAt - Date.now()) / 1000;
            if (remaining <= 0) {
                audio.pause();
                setSleepEndsAt(null);
                setSleepRemaining(0);
                toast.info('Sleep timer selesai — audio dijeda.');
                return;
            }
            setSleepRemaining(remaining);
        };

        tick();
        const interval = window.setInterval(tick, 1000);
        return () => window.clearInterval(interval);
    }, [sleepEndsAt, audio]);

    // Save progress when closing/backgrounding page
    useEffect(() => {
        const persist = () => {
            const cur = channelRef.current;
            if (cur?.type === 'recording' && cur.id && audio.currentTime > 10) {
                writeSavedProgress(
                    cur.id,
                    audio.currentTime,
                    isFinite(audio.duration) ? audio.duration : 0,
                );
            }
        };
        window.addEventListener('pagehide', persist);
        return () => window.removeEventListener('pagehide', persist);
    }, [audio]);

    useEffect(() => {
        const handlePlay = () => setPause(false);
        const handlePlaying = () => {
            setIsLoading(false);
            setPause(false);
        };
        const handlePause = () => {
            setPause(true);
            if (channel.type === 'recording' && channel.id && audio.currentTime > 10) {
                writeSavedProgress(
                    channel.id,
                    audio.currentTime,
                    isFinite(audio.duration) ? audio.duration : 0,
                );
            }
        };
        const handleWaiting = () => setIsLoading(true);
        const handleCanPlay = () => setIsLoading(false);
        const handleError = () => setErrors(true);
        const handleEnded = () => {
            if (channel.type === 'recording' && channel.id) {
                removeSavedProgress(channel.id);
                setResumePrompt(null);
            }
            if (sleepEndOfTrackRef.current) {
                setSleepEndOfTrack(false);
                toast.info('Sleep timer selesai di akhir rekaman.');
                return;
            }
            if (hasNext) playNext();
        };
        const handleTimeUpdate = () => {
            if (!isSeekingRef.current) {
                setCurrentTime(audio.currentTime);
            }
            if (channel.type === 'recording' && channel.id) {
                const now = Date.now();
                if (now - lastSavedAtRef.current >= 4000) {
                    lastSavedAtRef.current = now;
                    const dur = isFinite(audio.duration) ? audio.duration : 0;
                    writeSavedProgress(channel.id, audio.currentTime, dur);
                }
                if (audio.currentTime >= 15) {
                    setResumePrompt((prev) =>
                        prev && prev.id === channel.id ? null : prev,
                    );
                }
            }
        };
        const handleLoadedMetadata = () => {
            const dur = audio.duration === Infinity ? 0 : audio.duration;
            setDuration(dur);
            audio.playbackRate = playbackRate;
            if (channel.type === 'recording' && channel.id && dur > 0) {
                const saved = readSavedProgress()[String(channel.id)];
                if (saved && saved.time > 10 && saved.time < dur - 15 && audio.currentTime < 8) {
                    setResumePrompt({ id: channel.id, time: saved.time });
                } else if (saved && saved.time >= dur - 15) {
                    removeSavedProgress(channel.id);
                    setResumePrompt(null);
                }
            }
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
        setShowSleepMenu(false);
        setSleepEndsAt(null);
        setSleepEndOfTrack(false);
        setResumePrompt(null);
    };

    const handleResumeFromSaved = () => {
        if (!resumePrompt) return;
        try {
            audio.currentTime = resumePrompt.time;
            setCurrentTime(resumePrompt.time);
            if (audio.paused) {
                audio.play().catch((e) => console.error(e));
            }
        } catch (err) {
            console.error('Resume seek failed:', err);
        }
        setResumePrompt(null);
    };

    const handleDismissResume = () => {
        if (resumePrompt) removeSavedProgress(resumePrompt.id);
        setResumePrompt(null);
    };

    const startSleepMinutes = (minutes: number) => {
        setSleepEndOfTrack(false);
        setSleepEndsAt(Date.now() + minutes * 60 * 1000);
        setShowSleepMenu(false);
        toast.success(`Sleep timer diatur ${minutes} menit.`);
    };

    const startSleepEndOfTrack = () => {
        setSleepEndsAt(null);
        setSleepEndOfTrack(true);
        setShowSleepMenu(false);
        toast.success('Audio akan berhenti di akhir rekaman.');
    };

    const cancelSleepTimer = () => {
        setSleepEndsAt(null);
        setSleepEndOfTrack(false);
        setShowSleepMenu(false);
        toast.info('Sleep timer dibatalkan.');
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

                                        {/* Sleep Timer Control */}
                                        <div ref={sleepMenuRef} className="relative">
                                            <button
                                                type="button"
                                                aria-label="Sleep timer"
                                                aria-expanded={showSleepMenu}
                                                onClick={() => setShowSleepMenu((v) => !v)}
                                                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full border px-2 text-[10px] font-bold transition-colors ${
                                                    sleepEndsAt || sleepEndOfTrack
                                                        ? 'border-gold bg-gold/15 text-gold'
                                                        : 'border-brand-deep-foreground/15 bg-brand-deep-foreground/10 text-brand-deep-foreground/80 hover:border-gold/60 hover:text-gold'
                                                }`}
                                            >
                                                <Moon className="size-3.5" />
                                                {sleepEndsAt ? (
                                                    <span className="font-mono">
                                                        {formatCountdown(sleepRemaining)}
                                                    </span>
                                                ) : sleepEndOfTrack ? (
                                                    <span>Akhir</span>
                                                ) : null}
                                            </button>

                                            {showSleepMenu && (
                                                <div className="bg-brand-deep border-gold/40 text-brand-deep-foreground absolute right-0 bottom-10 z-50 w-44 rounded-xl border p-1.5 shadow-xl">
                                                    <p className="text-gold px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase">
                                                        Sleep Timer
                                                    </p>
                                                    {SLEEP_OPTIONS.map((mins) => (
                                                        <button
                                                            key={mins}
                                                            type="button"
                                                            onClick={() => startSleepMinutes(mins)}
                                                            className="hover:bg-brand-deep-foreground/10 flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors"
                                                        >
                                                            <span>{mins} menit</span>
                                                        </button>
                                                    ))}
                                                    {channel.type === 'recording' && (
                                                        <button
                                                            type="button"
                                                            onClick={startSleepEndOfTrack}
                                                            className={`hover:bg-brand-deep-foreground/10 flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                                                                sleepEndOfTrack ? 'text-gold' : ''
                                                            }`}
                                                        >
                                                            <span>Akhir rekaman</span>
                                                        </button>
                                                    )}
                                                    {(sleepEndsAt || sleepEndOfTrack) && (
                                                        <button
                                                            type="button"
                                                            onClick={cancelSleepTimer}
                                                            className="border-brand-deep-foreground/15 mt-1 flex w-full cursor-pointer items-center justify-center rounded-lg border-t px-2.5 pt-2 pb-1 text-xs font-semibold text-red-300 transition-colors hover:text-red-200"
                                                        >
                                                            Matikan Timer
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Resume saved position prompt */}
                        {channel.type === 'recording' &&
                            resumePrompt &&
                            resumePrompt.id === channel.id && (
                                <div className="border-gold/35 bg-gold/10 mt-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
                                    <button
                                        type="button"
                                        onClick={handleResumeFromSaved}
                                        className="text-gold inline-flex cursor-pointer items-center gap-1.5 font-semibold hover:underline"
                                    >
                                        <RotateCcw className="size-3.5 shrink-0" />
                                        <span>
                                            Lanjutkan dari {formatTime(resumePrompt.time)}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Abaikan posisi terakhir"
                                        onClick={handleDismissResume}
                                        className="text-brand-deep-foreground/70 hover:text-brand-deep-foreground inline-flex size-5 cursor-pointer items-center justify-center rounded-full"
                                    >
                                        <X className="size-3.5" />
                                    </button>
                                </div>
                            )}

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
