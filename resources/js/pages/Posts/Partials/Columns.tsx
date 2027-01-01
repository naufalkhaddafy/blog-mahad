 'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getLimitTextContent } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { ColumnDef } from '@tanstack/react-table';
import {
    Archive,
    ArrowUpDown,
    ClockArrowUp,
    Copy,
    Eye,
    FileEdit,
    MoreHorizontal,
    Pencil,
    RotateCcw,
    Rss,
    Send,
    Trash2,
} from 'lucide-react';
import { ModalDeletePost } from './ModalPost';
import { PostProps } from './Type';
import { toast } from 'sonner';

export const columns: ColumnDef<PostProps>[] = [
    {
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && 'indeterminate')
                }
                onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                aria-label="Select all"
            />
        ),
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label="Select row"
            />
        ),
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: 'id',
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() == 'asc')}
                >
                    No
                    <ArrowUpDown />
                </Button>
            );
        },
        cell: ({ row, table }) => {
            const from = (table.options.meta as any)?.from ?? 1;
            return <div className="pl-6">{from + row.index}</div>;
        },
    },
    {
        accessorKey: 'title',
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                >
                    Judul
                    <ArrowUpDown />
                </Button>
            );
        },
        cell: ({ row }) => {
            const title = row.getValue('title') as string;
            const category = row.original.category?.name ?? 'Tanpa Kategori';

            return (
                <div className="min-w-[240px] max-w-md space-y-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">
                        {getLimitTextContent(title, 85)}
                    </p>
                    <Badge variant="outline" className="text-[10px] font-medium">
                        {category}
                    </Badge>
                </div>
            );
        },
    },
    {
        accessorKey: 'created_at',
        header: 'Tanggal dibuat',
        cell: ({ row, table }) => {
            const isTrashed = Boolean((table.options.meta as any)?.isTrashed);
            if (isTrashed && row.original.deleted_at) {
                return (
                    <div className="text-xs">
                        <div>{row.getValue('created_at')}</div>
                        <div className="text-red-500">Dihapus: {row.original.deleted_at}</div>
                    </div>
                );
            }
            return <div>{row.getValue('created_at')}</div>;
        },
    },
    {
        accessorKey: 'tags',
        header: 'Bab',
        cell: ({ row }) => {
            const tags = row.getValue('tags');
            if (!Array.isArray(tags)) return <span className="text-muted-foreground text-xs">-</span>;

            return (
                <div className="flex max-w-[200px] flex-wrap gap-1">
                    {tags.length > 0 ? (
                        tags.map((tag) => (
                            <span
                                key={tag.value}
                                className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-[11px] font-medium capitalize"
                            >
                                {tag.label}
                            </span>
                        ))
                    ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                    )}
                </div>
            );
        },
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row, table }) => {
            const post = row.original;
            const isTrashed = Boolean((table.options.meta as any)?.isTrashed);
            const valueStatus = String(row.getValue('status') || '');
            const pillStyle =
                valueStatus === 'publish'
                    ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : valueStatus === 'pending'
                      ? 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                      : valueStatus === 'draft'
                        ? 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                        : 'border-border bg-muted text-muted-foreground';

            const icon =
                valueStatus === 'pending' ? (
                    <ClockArrowUp className="size-3.5" />
                ) : valueStatus === 'publish' ? (
                    <Rss className="size-3.5" />
                ) : valueStatus === 'draft' ? (
                    <FileEdit className="size-3.5" />
                ) : (
                    <Archive className="size-3.5" />
                );

            const label = valueStatus === 'publish' ? 'Published' : valueStatus;

            if (isTrashed || !post.id) {
                return (
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${pillStyle}`}
                    >
                        {icon}
                        {label}
                    </span>
                );
            }

            const nextAction = valueStatus === 'publish' ? 'draft' : 'publish';
            return (
                <button
                    type="button"
                    title={
                        valueStatus === 'publish'
                            ? 'Klik untuk jadikan Draft'
                            : 'Klik untuk langsung Publish'
                    }
                    onClick={() =>
                        router.post(
                            '/posts/bulk-action',
                            { ids: [post.id], action: nextAction },
                            { preserveScroll: true },
                        )
                    }
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize transition-opacity hover:opacity-80 ${pillStyle}`}
                >
                    {icon}
                    {label}
                </button>
            );
        },
    },
    {
        id: 'actions',
        enableHiding: false,
        cell: ({ row, table }) => {
            const post = row.original;
            const meta = (table.options.meta as any) || {};
            const onPreview = meta.onPreview;
            const isTrashed = Boolean(meta.isTrashed);

            const buildShareUrl = () => {
                const url = new URL(window.location.href);
                return `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ''}/${post.slug}`;
            };

            const copyLink = () => {
                navigator.clipboard.writeText(buildShareUrl()).then(() => {
                    toast.success('Link berhasil disalin!');
                });
            };

            const copyBroadcastText = () => {
                const summary = getLimitTextContent(post.description || '', 220);
                const categoryLabel = post.category?.name ? `#${post.category.name.replace(/\s+/g, '')}` : '';
                const text = [
                    `*${post.title}*`,
                    summary ? `\n${summary}` : '',
                    `\nBaca selengkapnya:\n${buildShareUrl()}`,
                    categoryLabel ? `\n${categoryLabel} #KajianIslamSangatta` : '\n#KajianIslamSangatta',
                ]
                    .filter(Boolean)
                    .join('\n');

                navigator.clipboard.writeText(text).then(() => {
                    toast.success('Format Telegram/WA berhasil disalin!');
                });
            };

            const handleRestore = () => {
                if (!post.id) return;
                router.post(`/posts/${post.id}/restore`, {}, { preserveScroll: true });
            };

            const handleForceDelete = () => {
                if (!post.id) return;
                if (!window.confirm(`Hapus permanen "${post.title}"? Gambar cover juga akan dihapus.`)) return;
                router.delete(`/posts/${post.id}/force-delete`, { preserveScroll: true });
            };

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {isTrashed ? (
                            <>
                                <DropdownMenuItem onClick={handleRestore}>
                                    <RotateCcw className="mr-2 size-4 text-green-600" />
                                    Pulihkan
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={handleForceDelete}
                                    className="text-red-600 focus:text-red-600"
                                >
                                    <Trash2 className="mr-2 size-4" />
                                    Hapus Permanen
                                </DropdownMenuItem>
                            </>
                        ) : (
                            <>
                                <DropdownMenuItem onClick={copyLink}>
                                    <Copy className="mr-2 size-4" />
                                    Salin link
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={copyBroadcastText}>
                                    <Send className="mr-2 size-4" />
                                    Salin format Telegram/WA
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onPreview?.(post)}>
                                    <Eye className="mr-2 size-4" />
                                    Preview
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href={`/posts/${post.id}/edit`}>
                                        <Pencil className="mr-2 size-4" />
                                        Edit
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild className="text-red-600 focus:text-red-600">
                                    <ModalDeletePost post={post} />
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    },
];
