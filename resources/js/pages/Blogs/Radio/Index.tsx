import { QuranPromoModal } from '@/components/blog/QuranPromoModal';
import { Container } from '@/components/Container';
import { SkeletonRadioCard } from '@/components/blog/SkeletonCards';
import { Card } from '@/components/ui/card';
import useRadio, { channelParams } from '@/hooks/useRadio';
import BlogLayout from '@/layouts/BlogLayout';
import { BreadcrumbItem } from '@/types';
// @ts-ignore
import { Head } from '@inertiajs/react';
import { CheckCheck, Headphones, Share2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Beranda',
        href: '/',
    },
    {
        title: 'Radio Online',
        href: '',
    },
];

const Index = ({ channels: initiateChannels }: { channels: channelParams[] }) => {
    const { setChannelPlay } = useRadio();
    const [copy, setCopy] = useState<{ [key: string]: boolean }>({});
    const [channels, setChannels] = useState<channelParams[]>(initiateChannels);
    const [isLoading, setIsLoading] = useState(true);
    // Initialize Laravel Echo for real-time updates
    useEffect(() => {
        window.Echo.channel('radio-update').listen('.RadioUpdate', (e: any) => {
            setChannels((prevChannels) => {
                return prevChannels.map((channel) => {
                    if (channel.id === e.data.id) {
                        // Kalau id sama, update dengan data baru
                        return { ...channel, ...e.data };
                    }
                    return channel; // kalau id beda, kembalikan channel asli
                });
            });
        });
        return () => {
            window.Echo.leave('radio-update');
        };
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => setIsLoading(false), 800);
        return () => clearTimeout(timer);
    }, []);

    const copyToClipboard = (channelId: number) => {
        const url = window.location.href;
        navigator.clipboard.writeText(url);
        setCopy({ ...copy, [channelId]: true });
        setTimeout(() => {
            setCopy({ [channelId]: false });
        }, 2000);
    };

    return (
        <>
            <QuranPromoModal />
            <Head title="Radio Islam Sangatta">
                <meta name="author" content="Kajian Islam Sangatta"></meta>
                <meta name="robots" content="index, follow"></meta>
                <meta
                    name="description"
                    content="Kajian Islam Sangatta, Media belajar untuk memperdalam pemahaman tentang Al-Qur'an, Hadits, dan ajaran Islam sesuai dengan pemahaman Salaf! - kajianislamsangatta.com"
                ></meta>
            </Head>
            <Container className="max-w-5xl">
                <header className="border-b border-border py-10">
                    <h1 className="sr-only">{'Radio Islam Sangatta'}</h1>
                    <div className="flex flex-wrap items-center justify-between gap-5">
                        <div>
                            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                                Radio Online
                            </p>
                            <h2 className="font-heading mt-1 text-2xl font-bold text-foreground lg:text-3xl">
                                Radio Islam Sangatta
                            </h2>
                            <p className="text-sm text-muted-foreground lg:text-lg">
                                Mendengarkan Kajian Islam Ilmiah
                            </p>
                        </div>
                    </div>
                </header>
                <section className="relative py-10">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {isLoading
                            ? Array.from({ length: 4 }).map((_, i) => (
                                <SkeletonRadioCard key={i} />
                            ))
                            : channels.map((channel, index) => (
                                <Card
                                    key={index}
                                    className="flex h-full flex-col p-5 transition-colors duration-150 hover:border-primary/50"
                                    onClick={() => setChannelPlay(channel)}
                                >
                                    <div className="flex h-full flex-col">
                                        <div className="flex gap-5">
                                            <img
                                                src={channel.image}
                                                className="aspect-square w-15"
                                                alt={channel.name}
                                            />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-start gap-3 sm:gap-4">
                                                    <h3 className="font-heading font-bold line-clamp-2">{channel.name}</h3>
                                                    {channel.status === 'live' ? (
                                                        <span className="mt-0.5 flex shrink-0 animate-pulse items-center rounded-sm bg-red-700 px-2 py-1 text-xs text-white">
                                                            Live
                                                        </span>
                                                    ) : null}
                                                </div>
                                                <p className="flex items-center gap-3 text-muted-foreground">
                                                    <Headphones className="size-4 lg:size-5" />{' '}
                                                    {channel.stats?.listeners}
                                                </p>
                                            </div>
                                        </div>
                                        <p className="my-4 line-clamp-2 text-muted-foreground">{channel.stats?.description}</p>
                                        <div className="mt-auto flex items-center gap-4">
                                            {copy[channel.id] ? (
                                                <span className="flex items-center gap-1 text-xs font-semibold text-primary antialiased">
                                                    <CheckCheck className="size-4" />
                                                    copied on clipboard
                                                </span>
                                            ) : (
                                                <Share2
                                                    className="size-4 cursor-pointer transition-colors duration-150 hover:text-primary lg:size-5"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        copyToClipboard(channel.id);
                                                    }}
                                                />
                                            )}
                                        </div>
                                    </div>
                                </Card>
                            ))}
                    </div>
                    <div className="mt-8 lg:mt-12 w-full">
                        <div className="mx-auto flex w-full flex-col items-center gap-4 rounded-lg bg-primary p-6 text-primary-foreground lg:flex-row lg:justify-between lg:p-10">
                            <h2 className="text-md text-center font-semibold lg:text-xl">
                                Dapatkan informasi siaran langsung
                            </h2>
                            <a
                                href="https://whatsapp.com/channel/0029Vb6el0O6WaKuf6lIDo32"
                                target="_blank"
                                rel="noreferrer"
                                className="text-md flex cursor-pointer items-center gap-2 rounded-md border-2 border-primary-foreground px-4 py-2 font-medium transition-colors duration-150 hover:bg-primary-foreground hover:text-primary lg:px-6 lg:py-3"
                            >
                                Gabung disini
                            </a>
                        </div>
                    </div>
                </section>
            </Container>
        </>
    );
};
export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout breadcrumbs={breadcrumbs} children={page} />;
