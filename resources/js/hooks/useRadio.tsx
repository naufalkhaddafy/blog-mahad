import { createContext, useContext, useEffect, useState } from 'react';
import { globalAudio } from '@/lib/globalAudio';

export type channelParams = {
    id: number;
    name: string;
    url?: string;
    description?: string;
    status?: string;
    auto_record?: boolean;
    image?: string;
    type?: 'live' | 'recording';
    file_path?: string;
    updated_at?: string;
    stats?: {
        name: string;
        listeners: number;
        description: string;
    };
};

type RadioContextType = {
    channel: channelParams;
    onPlay: boolean;
    playlist: channelParams[];
    currentIndex: number;
    channelUpdates: Record<number, Partial<channelParams>>;
    anyLive: boolean | null;
    setChannelPlay: (channelPlay?: channelParams) => void;
    setPlaylist: (list: channelParams[], startIndex?: number) => void;
    playNext: () => void;
    playPrev: () => void;
    hasNext: boolean;
    hasPrev: boolean;
};

const defaultChannel: channelParams = {
    id: 0,
    name: '',
    url: '',
    description: '',
    status: '',
    image: '',
    stats: {
        listeners: 0,
        name: '',
        description: '',
    },
};

const RadioContext = createContext<RadioContextType | undefined>(undefined);

const normalizeBroadcastPayload = (raw: any): Partial<channelParams> & { id: number } | null => {
    if (!raw || typeof raw.id === 'undefined') return null;

    const statusValue =
        typeof raw.status === 'object' && raw.status !== null ? raw.status.value : raw.status;

    return {
        id: Number(raw.id),
        name: raw.name,
        description: raw.description,
        status: statusValue,
        url: raw.url,
        image: raw.image,
        stats: {
            listeners: raw.stats?.listeners ?? raw.currentlisteners ?? 0,
            name: raw.stats?.name ?? raw.servertitle ?? raw.name ?? '',
            description: raw.stats?.description ?? raw.songtitle ?? raw.description ?? '',
        },
    };
};

export const RadioProvider = ({ children }: { children: React.ReactNode }) => {
    const [, forceUpdate] = useState(0);
    const [channelUpdates, setChannelUpdates] = useState<Record<number, Partial<channelParams>>>({});

    useEffect(() => {
        const unsub = globalAudio.subscribe(() => {
            forceUpdate((n) => n + 1);
        });
        return () => {
            unsub();
        };
    }, []);

    // Centralized real-time WebSocket subscription for radio status/title/listeners
    useEffect(() => {
        if (typeof window === 'undefined' || !window.Echo) return;

        const echoChannel = window.Echo.channel('radio-update');
        echoChannel.listen('.RadioUpdate', (e: any) => {
            const payload = normalizeBroadcastPayload(e?.data);
            if (!payload) return;

            setChannelUpdates((prev) => ({
                ...prev,
                [payload.id]: {
                    ...prev[payload.id],
                    ...payload,
                },
            }));

            // Sync currently playing live radio metadata in the bottom player
            const current = globalAudio.channel;
            if (current && current.type !== 'recording' && current.id === payload.id) {
                globalAudio.setChannel({
                    ...current,
                    ...payload,
                    stats: {
                        name: payload.stats?.name ?? current.stats?.name ?? '',
                        listeners: payload.stats?.listeners ?? current.stats?.listeners ?? 0,
                        description:
                            payload.stats?.description ?? current.stats?.description ?? '',
                    },
                });
            }
        });

        return () => {
            window.Echo.leave('radio-update');
        };
    }, []);

    const channel = globalAudio.channel ?? defaultChannel;
    const playlist = globalAudio.playlist;
    const currentIndex = globalAudio.currentIndex;

    const updateValues = Object.values(channelUpdates);
    const anyLive =
        updateValues.length > 0 ? updateValues.some((ch) => ch.status === 'live') : null;

    const setChannelPlay = (value?: channelParams | null) => {
        if (!value) {
            globalAudio.audio.pause();
            globalAudio.audio.src = '';
            globalAudio.setChannel(null);
            globalAudio.setPlaylist([], -1);
        } else {
            globalAudio.setChannel(value);
            const src =
                value.type === 'recording'
                    ? `/stream-recording/${value.id}?v=${value.updated_at ? new Date(value.updated_at).getTime() : Date.now()}`
                    : `${value.url}/stream`;
            globalAudio.audio.src = src;
            globalAudio.audio.play().catch((e) => console.error('Playback failed', e));
        }
    };

    const setPlaylist = (list: channelParams[], startIndex: number = 0) => {
        globalAudio.setPlaylist(list, startIndex);
        const track = list[startIndex];
        if (track) {
            const src =
                track.type === 'recording'
                    ? `/stream-recording/${track.id}?v=${track.updated_at ? new Date(track.updated_at).getTime() : Date.now()}`
                    : `${track.url}/stream`;
            globalAudio.audio.src = src;
            globalAudio.audio.play().catch((e) => console.error('Playback failed', e));
        }
    };

    const playNext = () => {
        if (currentIndex < playlist.length - 1) {
            const nextIndex = currentIndex + 1;
            globalAudio.setCurrentIndex(nextIndex);
            globalAudio.setChannel(playlist[nextIndex]);
            const track = playlist[nextIndex];
            const src =
                track.type === 'recording'
                    ? `/stream-recording/${track.id}?v=${track.updated_at ? new Date(track.updated_at).getTime() : Date.now()}`
                    : `${track.url}/stream`;
            globalAudio.audio.src = src;
            globalAudio.audio.play().catch((e) => console.error('Playback failed', e));
        }
    };

    const playPrev = () => {
        if (currentIndex > 0) {
            const prevIndex = currentIndex - 1;
            globalAudio.setCurrentIndex(prevIndex);
            globalAudio.setChannel(playlist[prevIndex]);
            const track = playlist[prevIndex];
            const src =
                track.type === 'recording'
                    ? `/stream-recording/${track.id}?v=${track.updated_at ? new Date(track.updated_at).getTime() : Date.now()}`
                    : `${track.url}/stream`;
            globalAudio.audio.src = src;
            globalAudio.audio.play().catch((e) => console.error('Playback failed', e));
        }
    };

    const hasNext = currentIndex < playlist.length - 1;
    const hasPrev = currentIndex > 0;

    useEffect(() => {
        if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

        if (channel.id !== 0) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: channel.name,
                artist: 'Kajian Islam Sangatta',
                album: channel.stats?.description || channel.description || 'Audio Kajian',
                artwork: [
                    {
                        src: channel.image || '/assets/logo-kis-new.png',
                        sizes: '512x512',
                        type: 'image/png',
                    },
                ],
            });

            navigator.mediaSession.setActionHandler('play', () => {
                globalAudio.audio.play().catch((e) => console.error(e));
            });
            navigator.mediaSession.setActionHandler('pause', () => {
                globalAudio.audio.pause();
            });
            navigator.mediaSession.setActionHandler('previoustrack', hasPrev ? playPrev : null);
            navigator.mediaSession.setActionHandler('nexttrack', hasNext ? playNext : null);
        } else {
            navigator.mediaSession.metadata = null;
        }
    }, [channel, hasPrev, hasNext]);

    const value: RadioContextType = {
        channel,
        setChannelPlay,
        onPlay: typeof window !== 'undefined' ? !globalAudio.audio.paused : false,
        playlist,
        currentIndex,
        channelUpdates,
        anyLive,
        setPlaylist,
        playNext,
        playPrev,
        hasNext,
        hasPrev,
    };

    return <RadioContext.Provider value={value}>{children}</RadioContext.Provider>;
};

const useRadio = () => {
    const context = useContext(RadioContext);
    if (!context) {
        throw new Error('useRadio must be used within a RadioProvider');
    }
    return context;
};

export default useRadio;
