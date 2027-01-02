import { useEffect, useRef, useState } from 'react';

export interface LiveRadioPayload {
    id: number;
    name?: string;
    url?: string;
    description?: string;
    status: string;
    image?: string | null;
    listeners: number;
    servertitle?: string | null;
    songtitle?: string | null;
    isOffline: boolean;
}

export type WsConnectionState = 'connected' | 'connecting' | 'disconnected' | 'unavailable';

const normalizeRadioEvent = (raw: any): LiveRadioPayload | null => {
    if (!raw || typeof raw.id === 'undefined') return null;

    const statusValue =
        typeof raw.status === 'object' && raw.status !== null
            ? String(raw.status.value ?? 'record')
            : String(raw.status ?? 'record');

    const songTitle = raw.stats?.description ?? raw.songtitle ?? null;
    const serverTitle = raw.stats?.name ?? raw.servertitle ?? raw.name ?? null;
    const listeners = Number(raw.stats?.listeners ?? raw.currentlisteners ?? 0) || 0;
    const isOffline =
        statusValue !== 'live' && typeof songTitle === 'string' && /offline/i.test(songTitle);

    return {
        id: Number(raw.id),
        name: raw.name,
        url: raw.url,
        description: raw.description,
        status: statusValue,
        image: raw.image ?? null,
        listeners,
        servertitle: serverTitle,
        songtitle: songTitle,
        isOffline,
    };
};

export function useRadioEcho(onUpdate: (payload: LiveRadioPayload) => void): WsConnectionState {
    const callbackRef = useRef(onUpdate);
    callbackRef.current = onUpdate;

    const [state, setState] = useState<WsConnectionState>('connecting');

    useEffect(() => {
        if (typeof window === 'undefined' || !window.Echo) {
            setState('unavailable');
            return;
        }

        const echo = window.Echo as any;
        const pusher = echo?.connector?.pusher;
        const conn = pusher?.connection;

        const syncState = () => {
            const s = conn?.state;
            if (s === 'connected') setState('connected');
            else if (s === 'connecting' || s === 'initialized') setState('connecting');
            else setState('disconnected');
        };

        if (conn) {
            syncState();
            conn.bind('connected', syncState);
            conn.bind('connecting', syncState);
            conn.bind('disconnected', syncState);
            conn.bind('unavailable', syncState);
            conn.bind('failed', syncState);
        }

        const channel = echo.channel('radio-update');
        const handler = (e: any) => {
            const normalized = normalizeRadioEvent(e?.data);
            if (normalized) {
                callbackRef.current(normalized);
            }
        };
        channel.listen('.RadioUpdate', handler);

        return () => {
            if (conn) {
                conn.unbind('connected', syncState);
                conn.unbind('connecting', syncState);
                conn.unbind('disconnected', syncState);
                conn.unbind('unavailable', syncState);
                conn.unbind('failed', syncState);
            }
            channel.stopListening('.RadioUpdate', handler);
        };
    }, []);

    return state;
}
