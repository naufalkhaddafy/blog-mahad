import Heading from '@/components/heading';
import InputError from '@/components/input-error';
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
import { CirclePlus, LoaderCircle, Minus, MoreHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ModalDeleteChannel } from './Partials/ModalChannel';
import UploadImageChannel from './Partials/UploadImageChannel';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Channel Radio',
        href: '/channels',
    },
];

const Index = ({ channels }: { channels: channelParams[] }) => {
    const { errors } = usePage().props;

    const [openForm, setOpenForm] = useState<boolean>(false);
    const [selectEditChannel, setSelectEditChannel] = useState<channelParams | null>(null);
    const [listChannel, setListChannel] = useState<boolean>(true);
    const [processing, setProcessing] = useState<boolean>(false);

    const handleOpenForm = async () => {
        await setSelectEditChannel(null);
        setOpenForm(!openForm);
        setListChannel(!listChannel);
    };
    const { data, setData, reset } = useForm({
        name: '',
        url: '',
        image: '',
        description: '',
        status: 'record',
        auto_record: true,
    });

    useEffect(() => {
        setOpenForm(!!selectEditChannel);
        setListChannel(!selectEditChannel);
        setData({
            name: selectEditChannel?.name || '',
            url: selectEditChannel?.url || '',
            status: selectEditChannel?.status || 'record',
            auto_record: selectEditChannel?.auto_record ?? true,
            image: selectEditChannel?.image || '',
            description: selectEditChannel?.description || '',
        });
    }, [selectEditChannel, setData]);

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const routeUrl =
            selectEditChannel !== null
                ? route('channels.update', selectEditChannel?.id)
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
                    reset();
                    setOpenForm(false);
                    setListChannel(true);
                },
                onFinish: () => setProcessing(false),
            },
        );
    };
    const handleChannelActive = (id: number, status: string) => {
        router.post('/channels/change-status', { id: id, status: status }, { preserveScroll: true });
    };

    const handleToggleAutoRecord = (id: number) => {
        router.post(`/channels/${id}/toggle-auto-record`, {}, { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Channel Radio" />
            <div className="px-4 py-5 sm:px-6 sm:py-6">
                <Heading
                    title="Pengaturan Channel Radio"
                    description="Kelola Channel Radio disini"
                />
                <div className="max-w-6xl">
                    <div className="w-full rounded-xl border p-4 shadow xl:col-span-4">
                        <div className="mb-6">
                            <Button
                                className="cursor-pointer"
                                onClick={handleOpenForm}
                            >
                                {openForm ? (
                                    <>
                                        <Minus /> Hide Form
                                    </>
                                ) : (
                                    <>
                                        <CirclePlus className="inline-block" /> Channel
                                    </>
                                )}
                            </Button>
                        </div>

                        {openForm && (
                            <form id="form-banner" onSubmit={onSubmit}>
                                <div className="my-5 grid grid-cols-3 gap-5 rounded-lg border-1 p-5">
                                    <div className="col-span-3 lg:col-span-1">
                                        <div>
                                            <UploadImageChannel
                                                setData={setData}
                                                data={data.image}
                                            />
                                        </div>
                                        <div className="py-2">
                                            <Label htmlFor="image">Link Image </Label>
                                            <Input
                                                id="image"
                                                type="text"
                                                className="w-full"
                                                value={data.image}
                                                onChange={(e) => setData('image', e.target.value)}
                                                placeholder="Masukan link gambar"
                                            />
                                            <InputError className="mt-2" message={errors.image} />
                                        </div>
                                    </div>
                                    <div className="col-span-3 grid h-fit gap-5 lg:col-span-2">
                                        <div>
                                            <Label htmlFor="name">Nama Channel</Label>
                                            <Input
                                                id="name"
                                                type="text"
                                                className="w-full"
                                                value={data.name}
                                                onChange={(e) => setData('name', e.target.value)}
                                                placeholder="Masukan nama channel"
                                            />
                                            <InputError className="mt-2" message={errors.name} />
                                        </div>
                                        <div>
                                            <Label htmlFor="url">Url</Label>
                                            <Input
                                                id="url"
                                                type="text"
                                                className="w-full"
                                                value={data.url}
                                                onChange={(e) => setData('url', e.target.value)}
                                                placeholder="Masukan Url https://..."
                                            />
                                            <InputError className="mt-2" message={errors.url} />
                                        </div>
                                        <div>
                                            <Label htmlFor="description">
                                                Deskripsi (optional)
                                            </Label>
                                            <Input
                                                id="description"
                                                type="text"
                                                className="w-full"
                                                value={data.description}
                                                onChange={(e) =>
                                                    setData('description', e.target.value)
                                                }
                                                placeholder="Masukan deskripsi"
                                            />
                                            <InputError
                                                className="mt-2"
                                                message={errors.description}
                                            />
                                        </div>

                                        <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                            <div>
                                                <Label htmlFor="form-auto-record" className="text-sm font-medium">
                                                    Auto Record saat Live
                                                </Label>
                                                <p className="text-muted-foreground text-xs">
                                                    Rekam siaran otomatis ketika channel terdeteksi LIVE / ONAIR.
                                                </p>
                                            </div>
                                            <Switch
                                                id="form-auto-record"
                                                checked={Boolean(data.auto_record)}
                                                onCheckedChange={(checked) => setData('auto_record', checked)}
                                            />
                                        </div>

                                        <div>
                                            <Button type="submit" disabled={processing}>
                                                {processing && (
                                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                                )}
                                                Simpan
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        )}

                        <div className="grid gap-4">
                            {listChannel &&
                                channels.map((item, index) => (
                                    <Card
                                        key={index}
                                        className="custom-scrollbar w-full min-w-0 max-w-full overflow-x-auto p-2 md:p-4"
                                    >
                                        <div className="flex items-center gap-1 md:gap-8">
                                            <div className="px-5">{index + 1}</div>
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                loading="lazy"
                                                className="aspect-square w-25 rounded-lg"
                                            />
                                            <div className="flex items-center gap-2 px-5 md:hidden">
                                                <Switch
                                                    id={`status-live-m-${item.id}`}
                                                    checked={item.status === 'live'}
                                                    onCheckedChange={(checked) =>
                                                        handleChannelActive(
                                                            item.id,
                                                            checked ? 'live' : `record`,
                                                        )
                                                    }
                                                />
                                                <Label htmlFor={`status-live-m-${item.id}`}>Live</Label>
                                            </div>

                                            <div className="w-full min-w-56 px-5">
                                                <h3 className="text-md font-bold text-ellipsis">
                                                    {item.name}
                                                </h3>
                                                <a
                                                    href={item.url || ''}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <div className="py-2 text-sm text-blue-600 underline">
                                                        {item.url}
                                                    </div>
                                                </a>
                                                <div className="text-sm">{item.description}</div>
                                            </div>
                                            <div className="hidden items-center gap-2 whitespace-nowrap md:flex">
                                                <Switch
                                                    id={`status-live-${item.id}`}
                                                    checked={item.status === 'live'}
                                                    onCheckedChange={(checked) =>
                                                        handleChannelActive(
                                                            item.id,
                                                            checked ? 'live' : `record`,
                                                        )
                                                    }
                                                />
                                                <Label htmlFor={`status-live-${item.id}`}>Live</Label>
                                            </div>
                                            <div className="flex items-center gap-2 whitespace-nowrap">
                                                <Switch
                                                    id={`auto-record-${item.id}`}
                                                    checked={item.auto_record !== false}
                                                    onCheckedChange={() => handleToggleAutoRecord(item.id)}
                                                />
                                                <Label htmlFor={`auto-record-${item.id}`}>Auto Record</Label>
                                            </div>
                                            <div className="mx-4 flex items-center gap-2 whitespace-nowrap lg:mx-0">
                                                <Switch
                                                    id={`status-active-${item.id}`}
                                                    checked={item.status !== 'unactive'}
                                                    onCheckedChange={(checked) =>
                                                        handleChannelActive(
                                                            item.id,
                                                            checked ? 'record' : 'unactive',
                                                        )
                                                    }
                                                />
                                                <Label htmlFor={`status-active-${item.id}`}>Aktif Siaran</Label>
                                            </div>
                                            <div className="p-5">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            className="h-8 w-8 p-0"
                                                        >
                                                            <MoreHorizontal />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>
                                                            Actions
                                                        </DropdownMenuLabel>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem asChild>
                                                            <button
                                                                className="w-full"
                                                                onClick={() =>
                                                                    setSelectEditChannel(item)
                                                                }
                                                            >
                                                                Edit
                                                            </button>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem asChild>
                                                            <ModalDeleteChannel channel={item} />
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </div>
                                    </Card>
                                ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
};

export default Index;
