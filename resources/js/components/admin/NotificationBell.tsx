import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, Info, Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface AlertItem {
    id: string;
    severity: 'danger' | 'warning' | 'info';
    title: string;
    description: string;
    href: string;
}

const STORAGE_KEY = 'admin_read_notifications_v1';

const getSignature = (item: AlertItem) => `${item.id}:${item.title}`;

const loadReadSignatures = (): string[] => {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
    } catch {
        return [];
    }
};

const saveReadSignatures = (signatures: string[]) => {
    if (typeof window === 'undefined') return;
    try {
        // Keep storage compact
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(signatures.slice(-50)));
    } catch {
        // Ignore storage quota / privacy mode errors
    }
};

export function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<AlertItem[]>([]);
    const [readSigs, setReadSigs] = useState<string[]>(() => loadReadSignatures());
    const [loading, setLoading] = useState(false);
    const [loaded, setLoaded] = useState(false);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/notifications', {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const data = await res.json();
                setItems(Array.isArray(data.items) ? data.items : []);
            }
        } catch {
            // Silent fail on network blip
        } finally {
            setLoading(false);
            setLoaded(true);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    useEffect(() => {
        if (open) fetchNotifications();
    }, [open]);

    const readSet = useMemo(() => new Set(readSigs), [readSigs]);
    const unreadItems = useMemo(
        () => items.filter((item) => !readSet.has(getSignature(item))),
        [items, readSet],
    );
    const dangerCount = unreadItems.filter((i) => i.severity === 'danger').length;

    const markRead = (item: AlertItem) => {
        const sig = getSignature(item);
        if (readSet.has(sig)) return;
        const next = [...readSigs, sig];
        setReadSigs(next);
        saveReadSignatures(next);
    };

    const markAllRead = () => {
        const merged = Array.from(new Set([...readSigs, ...items.map(getSignature)]));
        setReadSigs(merged);
        saveReadSignatures(merged);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="relative size-8 shrink-0 sm:size-9"
                    aria-label="Notifikasi admin"
                >
                    <Bell className="size-4" />
                    {unreadItems.length > 0 && (
                        <span
                            className={cn(
                                'absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white',
                                dangerCount > 0 ? 'bg-red-600' : 'bg-amber-500',
                            )}
                        >
                            {unreadItems.length > 9 ? '9+' : unreadItems.length}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[min(21rem,calc(100vw-1.5rem))] p-0">
                <div className="flex items-center justify-between gap-2 border-b px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">Notifikasi Sistem</span>
                        {unreadItems.length > 0 && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                                {unreadItems.length} baru
                            </span>
                        )}
                    </div>
                    {unreadItems.length > 0 && (
                        <button
                            type="button"
                            onClick={markAllRead}
                            className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                        >
                            <CheckCheck className="size-3.5" />
                            Tandai dibaca
                        </button>
                    )}
                </div>

                <div className="max-h-80 overflow-y-auto">
                    {loading && !loaded ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                            <Loader2 className="size-4 animate-spin" /> Memuat...
                        </div>
                    ) : items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-8 text-center">
                            <CheckCircle2 className="size-7 text-emerald-500/80" />
                            <p className="text-sm font-medium">Semua terlihat aman</p>
                            <p className="text-xs text-muted-foreground">Tidak ada peringatan sistem saat ini.</p>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {items.map((item) => {
                                const isUnread = !readSet.has(getSignature(item));
                                const Icon =
                                    item.severity === 'danger'
                                        ? ShieldAlert
                                        : item.severity === 'warning'
                                          ? AlertTriangle
                                          : Info;
                                return (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        onClick={() => {
                                            markRead(item);
                                            setOpen(false);
                                        }}
                                        className={cn(
                                            'flex items-start gap-2.5 px-3.5 py-3 transition-colors hover:bg-muted/50',
                                            isUnread ? 'bg-primary/[0.04]' : 'opacity-70',
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg',
                                                item.severity === 'danger'
                                                    ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                                    : item.severity === 'warning'
                                                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                                      : 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
                                            )}
                                        >
                                            <Icon className="size-3.5" />
                                        </span>
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-xs font-semibold leading-snug text-foreground">{item.title}</p>
                                                {isUnread && (
                                                    <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                                                )}
                                            </div>
                                            <p className="text-[11px] leading-snug text-muted-foreground">{item.description}</p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
