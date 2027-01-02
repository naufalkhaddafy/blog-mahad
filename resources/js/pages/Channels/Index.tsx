import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { channelParams } from '@/hooks/useRadio';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    CirclePlus,
    ExternalLink,
    LoaderCircle,
    MoreHorizontal,
    Pencil,
    Radio,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { ModalDeleteChannel } from './Partials/ModalChannel';
import UploadImageChannel from './Partials/UploadImageChannel';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Channel Radio',
        href: '/channels',
    },
];

const getStatusBadge = (status?: string) => {
    if (status === 'live') {
        return (
            <Badge
                variant="outline"
                className="border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
            >
                <span className="relative flex size-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-red-500" />
                </span>
                LIVE
            </Badge>
        );
    }

    if (status === 'unactive') {
        return (
            <Badge variant="outline" className="text-muted-foreground">
                Nonaktif
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className="border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
        >
            Standby
        </Badge>
    );
};

const Index = ({ channels }: { channels: channelParams[] }) => {
    const { errors } = usePage().props;

    const [openForm, setOpenForm] = useState<boolean>(false);
    const [selectEditChannel, setSelectEditChannel] = useState<channelParams | null>(null);
    const [processing, setProcessing] = useState<boolean>(false);
    const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

    const { data, setData, reset } = useForm({
        name: '',
        url: '',
        image: '' as string | File,
        description: '',
        status: 'record',
        auto_record: true,
    });

    const handleOpenCreate = () => {
        setSelectEditChannel(null);
        reset();
        setData({
            name: '',
            url: '',
            image: '',
            description: '',
            status: 'record',
            auto_record: true,
        });
        setOpenForm(true);
    };

    const handleEdit = (item: channelParams) => {
        setSelectEditChannel(item);
        setData({
            name: item.name || '',
            url: item.url || '',
            status: item.status || 'record',
            auto_record: item.auto_record ?? true,
            image: item.image || '',
            description: item.description || '',
        });
        setOpenForm(true);
    };

    const handleCloseForm = () => {
        setOpenForm(false);
        setSelectEditChannel(null);
        reset();
    };

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const routeUrl =
            selectEditChannel !== null
                ? route('channels.update', selectEditChannel.id)
                : route('channels.store');

        router.post(
            routeUrl,
            {
                _method: selectEditChannel !== null ? 'patch' : 'post',
                ...data,
            },
            {
                onStart: () => setProcessing(true),
                onSuccess: () => {
                    handleCloseForm();
                },
                onFinish: () => setProcessing(false),
            },
        );
    };

    const handleChannelActive = (id: number, status: string) => {
        router.post('/channels/change-status', { id, status }, { preserveScroll: true });
    };

    const handleToggleAutoRecord = (id: number) => {
        router.post(`/channels/${id}/toggle-auto-record`, {}, { preserveScroll: true });
    };

    const liveCount = channels.filter((c) => c.status === 'live').length;
    const standbyCount = channels.filter((c) => c.status === 'record').length;
    const inactiveCount = channels.filter((c) => c.status === 'unactive').length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Channel Radio" />
            <div className="w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <Heading
                        title="Pengaturan Channel Radio"
                        description="Kelola stream siaran, status live, dan perekaman otomatis."
                    />
                    <div className="shrink-0">
                        {openForm ? (
                            <Button
                                type="button"
                                variant="outline"
                                className="cursor-pointer"
                                onClick={handleCloseForm}
                            >
                                <X className="h-4 w-4" />
                                Tutup Form
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                className="cursor-pointer"
                                onClick={handleOpenCreate}
                            >
                                <CirclePlus className="h-4 w-4" />
                                Tambah Channel
                            </Button>
                        )}
                    </div>
                </div>

                {!openForm && channels.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="secondary" className="font-normal">
                            Total: <span className="ml-1 font-semibold">{channels.length}</span>
                        </Badge>
                        {liveCount > 0 && (
                            <Badge
                                variant="outline"
                                className="border-red-500/35 bg-red-500/10 font-normal text-red-600 dark:text-red-400"
                            >
                                Live: <span className="ml-1 font-semibold">{liveCount}</span>
                            </Badge>
                        )}
                        <Badge
                            variant="outline"
                            className="border-emerald-500/35 bg-emerald-500/10 font-normal text-emerald-700 dark:text-emerald-300"
                        >
                            Standby: <span className="ml-1 font-semibold">{standbyCount}</span>
                        </Badge>
                        {inactiveCount > 0 && (
                            <Badge variant="outline" className="text-muted-foreground font-normal">
                                Nonaktif: <span className="ml-1 font-semibold">{inactiveCount}</span>
                            </Badge>
                        )}
                    </div>
                )}

                {openForm ? (
                    <Card className="overflow-hidden p-0">
                        <div className="flex items-center justify-between border-b px-4 py-3.5 sm:px-6">
                            <div>
                                <h2 className="text-base font-semibold">
                                    {selectEditChannel ? 'Edit Channel' : 'Tambah Channel Baru'}
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    {selectEditChannel
                                        ? `Memperbarui konfigurasi "${selectEditChannel.name}".`
                                        : 'Isi detail stream radio yang akan dipantau sistem.'}
                                </p>
                            </div>
                        </div>

                        <form id="form-channel" onSubmit={onSubmit} className="p-4 sm:p-6">
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                <div className="space-y-3 lg:col-span-4">
                                    <UploadImageChannel setData={setData} data={data.image} />
                                    <div className="space-y-1.5">
                                        <Label htmlFor="channel-image-url">Link Gambar (opsional)</Label>
                                        <Input
                                            id="channel-image-url"
                                            type="text"
                                            className="w-full"
                                            value={typeof data.image === 'string' ? data.image : ''}
                                            onChange={(e) => setData('image', e.target.value)}
                                            placeholder="https://..."
                                        />
                                        <InputError className="mt-1" message={errors.image} />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-4 lg:col-span-8">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="name">Nama Channel</Label>
                                        <Input
                                            id="name"
                                            type="text"
                                            className="w-full"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            placeholder="Contoh: Radio Kajian Islam Sangatta"
                                        />
                                        <InputError className="mt-1" message={errors.name} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="url">URL Stream</Label>
                                        <Input
                                            id="url"
                                            type="text"
                                            className="w-full"
                                            value={data.url}
                                            onChange={(e) => setData('url', e.target.value)}
                                            placeholder="https://..."
                                        />
                                        <InputError className="mt-1" message={errors.url} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="description">Deskripsi (opsional)</Label>
                                        <Input
                                            id="description"
                                            type="text"
                                            className="w-full"
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            placeholder="Keterangan singkat siaran channel ini"
                                        />
                                        <InputError className="mt-1" message={errors.description} />
                                    </div>

                                    <div className="bg-muted/30 flex items-center justify-between gap-4 rounded-xl border p-3.5">
                                        <div className="min-w-0">
                                            <Label
                                                htmlFor="form-auto-record"
                                                className="cursor-pointer text-sm font-medium"
                                            >
                                                Auto Record saat Live
                                            </Label>
                                            <p className="text-muted-foreground mt-0.5 text-xs">
                                                Rekam siaran otomatis ketika channel terdeteksi LIVE / ONAIR.
                                            </p>
                                        </div>
                                        <Switch
                                            id="form-auto-record"
                                            checked={Boolean(data.auto_record)}
                                            onCheckedChange={(checked) =>
                                                setData('auto_record', checked)
                                            }
                                        />
                                    </div>

                                    <div className="mt-2 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleCloseForm}
                                            disabled={processing}
                                        >
                                            Batal
                                        </Button>
                                        <Button type="submit" disabled={processing}>
                                            {processing && (
                                                <LoaderCircle className="h-4 w-4 animate-spin" />
                                            )}
                                            {selectEditChannel ? 'Simpan Perubahan' : 'Simpan Channel'}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </Card>
                ) : channels.length === 0 ? (
                    <Card className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                        <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
                            <Radio className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium">Belum ada channel radio</p>
                            <p className="text-muted-foreground text-sm">
                                Tambahkan channel stream pertama untuk mulai memantau siaran.
                            </p>
                        </div>
                        <Button type="button" onClick={handleOpenCreate} className="mt-1">
                            <CirclePlus className="h-4 w-4" />
                            Tambah Channel
                        </Button>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        {channels.map((item) => {
                            const hasImage = Boolean(item.image) && !brokenImages[item.id];
                            const isLive = item.status === 'live';
                            const isActive = item.status !== 'unactive';
                            const isAutoRecord = item.auto_record !== false;

                            return (
                                <Card
                                    key={item.id}
                                    className="flex min-w-0 flex-col justify-between overflow-hidden p-0 transition-shadow hover:shadow-md"
                                >
                                    <div className="flex items-start gap-3.5 p-4">
                                        <div className="bg-muted relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border sm:size-16">
                                            {hasImage ? (
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    onError={() =>
                                                        setBrokenImages((prev) => ({
                                                            ...prev,
                                                            [item.id]: true,
                                                        }))
                                                    }
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <Radio className="text-muted-foreground size-6" />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate text-sm font-semibold sm:text-base">
                                                    {item.name}
                                                </h3>
                                                {getStatusBadge(item.status)}
                                                {!isAutoRecord && (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-muted-foreground text-[10px]"
                                                    >
                                                        Auto Rec OFF
                                                    </Badge>
                                                )}
                                            </div>

                                            {item.url && (
                                                <a
                                                    href={item.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={item.url}
                                                    className="text-primary inline-flex max-w-full items-center gap-1 text-xs hover:underline"
                                                >
                                                    <span className="truncate">{item.url}</span>
                                                    <ExternalLink className="size-3 shrink-0" />
                                                </a>
                                            )}

                                            {item.description && (
                                                <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>

                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 shrink-0"
                                                    aria-label={`Aksi untuk ${item.name}`}
                                                >
                                                    <MoreHorizontal className="size-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-40">
                                                <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() => handleEdit(item)}
                                                    className="cursor-pointer"
                                                >
                                                    <Pencil className="mr-2 size-3.5" />
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem asChild>
                                                    <ModalDeleteChannel channel={item} />
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>

                                    <div className="bg-muted/25 grid grid-cols-3 divide-x border-t">
                                        <div className="flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 sm:flex-row sm:justify-between sm:px-4 sm:py-3">
                                            <Label
                                                htmlFor={`status-live-${item.id}`}
                                                className="cursor-pointer text-xs font-medium"
                                            >
                                                Live
                                            </Label>
                                            <Switch
                                                id={`status-live-${item.id}`}
                                                checked={isLive}
                                                onCheckedChange={(checked) =>
                                                    handleChannelActive(
                                                        item.id,
                                                        checked ? 'live' : 'record',
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 sm:flex-row sm:justify-between sm:px-4 sm:py-3">
                                            <Label
                                                htmlFor={`auto-record-${item.id}`}
                                                className="cursor-pointer text-center text-xs font-medium whitespace-nowrap"
                                            >
                                                Auto Rec
                                            </Label>
                                            <Switch
                                                id={`auto-record-${item.id}`}
                                                checked={isAutoRecord}
                                                onCheckedChange={() =>
                                                    handleToggleAutoRecord(item.id)
                                                }
                                            />
                                        </div>

                                        <div className="flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 sm:flex-row sm:justify-between sm:px-4 sm:py-3">
                                            <Label
                                                htmlFor={`status-active-${item.id}`}
                                                className="cursor-pointer text-xs font-medium"
                                            >
                                                Aktif
                                            </Label>
                                            <Switch
                                                id={`status-active-${item.id}`}
                                                checked={isActive}
                                                onCheckedChange={(checked) =>
                                                    handleChannelActive(
                                                        item.id,
                                                        checked ? 'record' : 'unactive',
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>
        </AppLayout>
    );
};

export default Index;
