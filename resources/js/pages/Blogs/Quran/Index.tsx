import { QuranWidget } from '@/components/blog/QuranWidget';
import { Container } from '@/components/Container';
import BlogLayout from '@/layouts/BlogLayout';
import { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import {
    Apple,
    Chrome,
    EllipsisVertical,
    MonitorSmartphone,
    PlusSquare,
    Share,
    Smartphone,
} from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Beranda', href: '/' },
    { title: 'Al-Quran Digital', href: '/al-quran' },
];

const steps = {
    android: [
        {
            icon: Chrome,
            title: 'Buka di Chrome',
            desc: (
                <>
                    Buka tautan ini di browser Chrome Android:{' '}
                    <a
                        href="https://quran-app.kajianislamsangatta.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-semibold underline decoration-[var(--accent-gold)] underline-offset-2"
                    >
                        quran-app.kajianislamsangatta.com
                    </a>
                </>
            ),
        },
        {
            icon: EllipsisVertical,
            title: 'Ketuk Menu (⋮)',
            desc: 'Ketuk ikon titik tiga di pojok kanan atas browser.',
        },
        {
            icon: PlusSquare,
            title: 'Tambahkan ke Layar Utama',
            desc: 'Pilih "Add to Home screen" / "Tambahkan ke Layar utama", lalu ketuk "Add".',
        },
    ],
    ios: [
        {
            icon: Smartphone,
            title: 'Buka di Safari',
            desc: (
                <>
                    Buka tautan ini di browser Safari iPhone/iPad:{' '}
                    <a
                        href="https://quran-app.kajianislamsangatta.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-semibold underline decoration-[var(--accent-gold)] underline-offset-2"
                    >
                        quran-app.kajianislamsangatta.com
                    </a>
                </>
            ),
        },
        {
            icon: Share,
            title: 'Ketuk Tombol Share',
            desc: 'Ketuk ikon Share (kotak dengan panah ke atas) di bagian bawah Safari.',
        },
        {
            icon: PlusSquare,
            title: 'Add to Home Screen',
            desc: 'Gulir ke bawah dan pilih "Add to Home Screen", lalu ketuk "Add".',
        },
    ],
};

const StepList = ({ platform }: { platform: 'android' | 'ios' }) => (
    <div className="bg-background rounded-2xl p-5">
        <h3 className="font-heading text-foreground mb-4 flex items-center gap-2 text-base font-bold">
            <span className="bg-brand-deep text-gold inline-flex size-8 items-center justify-center rounded-lg">
                {platform === 'android' ? (
                    <Chrome className="size-4" />
                ) : (
                    <Apple className="size-4" />
                )}
            </span>
            {platform === 'android' ? 'Android (Chrome)' : 'iPhone / iPad (Safari)'}
        </h3>
        <ol className="space-y-3.5">
            {steps[platform].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                    <span className="bg-primary text-primary-foreground mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                        {i + 1}
                    </span>
                    <div>
                        <p className="text-foreground text-sm font-semibold">{step.title}</p>
                        <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                            {step.desc}
                        </p>
                    </div>
                </li>
            ))}
        </ol>
    </div>
);

const Index = () => {
    const [activeTab, setActiveTab] = useState<'android' | 'ios'>('android');

    return (
        <>
            <Head title="Al-Quran Digital - Sangatta">
                <meta name="author" content="Kajian Islam Sangatta" />
                <meta name="robots" content="index, follow" />
                <meta
                    head-key="description"
                    name="description"
                    content="Baca Al-Quran Digital terlengkap dengan terjemahan dan audio murottal di Kajian Islam Sangatta. Media belajar untuk memperdalam pemahaman tentang Al-Qur'an."
                />
            </Head>

            <section className="pt-8 pb-6 lg:pt-12">
                <Container className="max-w-6xl">
                    <div className="inline-flex items-center gap-2">
                        <span className="bg-gold inline-block h-1.5 w-1.5 rotate-45" />
                        <p className="text-gold-strong text-[11px] font-semibold tracking-[0.22em] uppercase">
                            Fitur Digital · Tanpa Iklan
                        </p>
                    </div>
                    <h1 className="font-heading text-foreground mt-2 text-3xl font-bold tracking-tight lg:text-4xl">
                        Al-Quran Digital
                    </h1>
                    <p className="text-muted-foreground mt-2 max-w-2xl text-sm lg:text-base">
                        Membaca dan mendengarkan Kalamullah secara online, ringan, dan bebas
                        gangguan iklan.
                    </p>
                </Container>
            </section>

            <section className="pb-16">
                <Container className="max-w-6xl space-y-10">
                    <QuranWidget />

                    <div className="border-border bg-card rounded-3xl border p-6 sm:p-8">
                        <div className="mb-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                            <span className="bg-brand-deep text-gold flex size-12 shrink-0 items-center justify-center rounded-xl">
                                <MonitorSmartphone className="size-6" />
                            </span>
                            <div>
                                <h2 className="font-heading text-foreground text-xl font-bold sm:text-2xl">
                                    Pasang di Layar Utama HP
                                </h2>
                                <p className="text-muted-foreground text-sm">
                                    Akses Al-Quran Digital lebih cepat seperti aplikasi tanpa
                                    membuka browser berulang kali.
                                </p>
                            </div>
                        </div>

                        <div className="mb-4 flex gap-2 md:hidden">
                            <button
                                type="button"
                                onClick={() => setActiveTab('android')}
                                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                                    activeTab === 'android'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-secondary text-secondary-foreground'
                                }`}
                            >
                                <Chrome className="size-4" />
                                Android
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('ios')}
                                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                                    activeTab === 'ios'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-secondary text-secondary-foreground'
                                }`}
                            >
                                <Apple className="size-4" />
                                iPhone / iPad
                            </button>
                        </div>

                        <div className="md:hidden">
                            <StepList platform={activeTab} />
                        </div>

                        <div className="hidden gap-5 md:grid md:grid-cols-2">
                            <StepList platform="android" />
                            <StepList platform="ios" />
                        </div>
                    </div>
                </Container>
            </section>
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout breadcrumbs={breadcrumbs} children={page} />;
