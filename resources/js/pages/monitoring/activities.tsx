import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { format, formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import { ScrollText, Search, X } from 'lucide-react';
import { useState } from 'react';

interface ActivityRow {
    id: number;
    action: string;
    subject_type: string | null;
    subject_id: number | null;
    description: string;
    ip_address: string | null;
    created_at: string;
    user?: { id: number; name: string } | null;
}

interface PaginationLinkType {
    url: string | null;
    label: string;
    active: boolean;
}

interface ActivitiesProps {
    activities: {
        data: ActivityRow[];
        links: PaginationLinkType[];
        total: number;
        from: number | null;
        to: number | null;
        last_page: number;
    };
    filters: {
        search?: string;
        action?: string;
    };
    actions: string[];
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Activity Log', href: '/activity-logs' },
];

const actionBadgeClass = (action: string) => {
    if (action.includes('delete') || action.includes('destroy') || action.includes('force')) {
        return 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400';
    }
    if (action.includes('create') || action.includes('store') || action.includes('publish')) {
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
    }
    if (action.includes('update') || action.includes('toggle') || action.includes('trim')) {
        return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400';
    }
    return 'border-border bg-muted text-foreground';
};

export default function Activities({ activities, filters, actions }: ActivitiesProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [action, setAction] = useState(filters.action ?? '');

    const apply = (nextSearch = search, nextAction = action) => {
        router.get(
            '/activity-logs',
            {
                search: nextSearch.trim() || undefined,
                action: nextAction || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Activity Log Admin" />

            <div className="flex min-w-0 flex-col gap-5 overflow-x-clip px-4 py-5 sm:gap-6 sm:px-6 sm:py-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Activity Log</h1>
                        <p className="text-sm text-muted-foreground">
                            Riwayat perubahan penting oleh admin (postingan, rekaman, channel, jadwal, dan pengaturan).
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <select
                            value={action}
                            onChange={(e) => {
                                setAction(e.target.value);
                                apply(search, e.target.value);
                            }}
                            className="h-9 rounded-md border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="">Semua Aksi</option>
                            {actions.map((a) => (
                                <option key={a} value={a}>
                                    {a}
                                </option>
                            ))}
                        </select>

                        <div className="relative min-w-0 sm:w-60">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && apply(search, action)}
                                placeholder="Cari aktivitas..."
                                className="h-9 pl-8 pr-8 text-xs"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch('');
                                        apply('', action);
                                    }}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="size-3.5" />
                                </button>
                            )}
                        </div>
                        <Button size="sm" variant="outline" className="h-9" onClick={() => apply()}>
                            Filter
                        </Button>
                    </div>
                </div>

                <Card className="min-w-0 overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-4">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ScrollText className="size-4 text-primary" />
                            Catatan Aktivitas
                        </CardTitle>
                        <span className="text-xs tabular-nums text-muted-foreground">
                            {activities.from || 0}–{activities.to || 0} dari {activities.total}
                        </span>
                    </CardHeader>
                    <CardContent className="overflow-x-auto p-0">
                        <Table className="min-w-[680px]">
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[170px]">Waktu</TableHead>
                                    <TableHead className="w-[140px]">Admin</TableHead>
                                    <TableHead className="w-[160px]">Aksi</TableHead>
                                    <TableHead>Deskripsi</TableHead>
                                    <TableHead className="w-[130px]">IP</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {activities.data.length > 0 ? (
                                    activities.data.map((row) => (
                                        <TableRow key={row.id}>
                                            <TableCell className="text-xs">
                                                <div className="font-medium">
                                                    {format(new Date(row.created_at), 'dd MMM yyyy, HH:mm')}
                                                </div>
                                                <div className="text-muted-foreground">
                                                    {formatDistanceToNow(new Date(row.created_at), { addSuffix: true, locale: id })}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm font-medium">
                                                {row.user?.name ?? <span className="text-muted-foreground">Sistem</span>}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={cn('font-mono text-[10px]', actionBadgeClass(row.action))}>
                                                    {row.action}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm">{row.description}</TableCell>
                                            <TableCell className="font-mono text-xs text-muted-foreground">
                                                {row.ip_address ?? '-'}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-28 text-center text-sm text-muted-foreground">
                                            Belum ada aktivitas yang tercatat.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>

                        {activities.last_page > 1 && (
                            <div className="border-t px-4 py-3">
                                <Pagination>
                                    <PaginationContent>
                                        {activities.links.map((link, i) => {
                                            if (link.label.includes('&laquo;')) {
                                                return link.url ? (
                                                    <PaginationItem key={i}>
                                                        <PaginationPrevious
                                                            href={link.url}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                router.get(link.url!, {}, { preserveScroll: true });
                                                            }}
                                                        />
                                                    </PaginationItem>
                                                ) : null;
                                            }
                                            if (link.label.includes('&raquo;')) {
                                                return link.url ? (
                                                    <PaginationItem key={i}>
                                                        <PaginationNext
                                                            href={link.url}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                router.get(link.url!, {}, { preserveScroll: true });
                                                            }}
                                                        />
                                                    </PaginationItem>
                                                ) : null;
                                            }
                                            if (link.label === '...') {
                                                return (
                                                    <PaginationItem key={i}>
                                                        <PaginationEllipsis />
                                                    </PaginationItem>
                                                );
                                            }
                                            return (
                                                <PaginationItem key={i}>
                                                    <PaginationLink
                                                        href={link.url ?? '#'}
                                                        isActive={link.active}
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            if (link.url) router.get(link.url, {}, { preserveScroll: true });
                                                        }}
                                                    >
                                                        {link.label}
                                                    </PaginationLink>
                                                </PaginationItem>
                                            );
                                        })}
                                    </PaginationContent>
                                </Pagination>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
