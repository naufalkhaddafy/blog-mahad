import { Container } from '@/components/Container';
import { QuranWidget } from '@/components/blog/QuranWidget';
import BlogLayout from '@/layouts/BlogLayout';
import { BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { Apple, Chrome, EllipsisVertical, MonitorSmartphone, PlusSquare, Share, Smartphone } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Beranda',
        href: '/',
    },
    {
        title: 'Al-Quran Digital',
        href: '',
    },
];

const steps = {
    android: [
        {
            icon: Chrome,
            title: 'Buka di Chrome ',
            desc: (<>Buka link berikut menggunakan browser Chrome di HP Android kamu. <a href="https://quran-app.kajianislamsangatta.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline hover:text-primary/80">Klik disini</a></>),
        },
        {
            icon: EllipsisVertical,
            title: 'Ketuk Menu (⋮)',
            desc: 'Ketuk ikon titik tiga di pojok kanan atas browser.',
        },
        {
            icon: PlusSquare,
            title: '"Add to Home screen"',
            desc: 'Pilih opsi "Add to Home screen" atau "Tambahkan ke Layar utama", lalu ketuk "Add".',
        },
    ],
    ios: [
        {
            icon: Smartphone,
            title: 'Buka di Safari ',
            desc: (<>Buka link berikut menggunakan browser Safari di iPhone/iPad kamu. <a href="https://quran-app.kajianislamsangatta.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline hover:text-primary/80">Klik disini</a></>),
        },
        {
            icon: Share,
            title: 'Ketuk Tombol Share',
            desc: 'Ketuk ikon Share (kotak dengan panah ke atas) di bagian bawah layar.',
        },
        {
            icon: PlusSquare,
            title: '"Add to Home Screen"',
            desc: 'Scroll ke bawah dan pilih "Add to Home Screen", lalu ketuk "Add".',
        },
    ],
};

const Index = () => {
    const [activeTab, setActiveTab] = useState<'android' | 'ios'>('android');

    return (
        <>
            <Head title="Al-Quran Digital - Sangatta">
                <meta name="author" content="Kajian Islam Sangatta"></meta>
                <meta name="robots" content="index, follow"></meta>
                <meta
                    name="description"
                    content="Baca Al-Quran Digital terlengkap dengan terjemahan dan audio murottal di Kajian Islam Sangatta. Media belajar untuk memperdalam pemahaman tentang Al-Qur'an."
                ></meta>
            </Head>
            <Container className="max-w-5xl py-10">
                <header className="mb-10 text-center lg:text-left">
                        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                            Fitur Digital
                        </p>
                        <h1 className="font-heading text-3xl font-bold text-foreground lg:text-4xl">
                            Al-Quran Digital
                        </h1>
                        <p className="mt-2 text-muted-foreground lg:text-lg">
                            Membaca dan Mendengarkan Kalamullah secara Online
                        </p>
                </header>
                {/* Install to Home Screen Section */}
                <section className="mb-20">
                        <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
                            <div className="mb-6 flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <MonitorSmartphone className="h-6 w-6" />
                                </div>
                                <div>
                                    <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
                                        Install Sekarang di HP Antum
                                    </h2>
                                    <p className="text-sm text-muted-foreground">
                                        Akses Al-Quran lebih cepat langsung dari layar utama tanpa gangguan iklan
                                    </p>
                                </div>
                            </div>

                            {/* Mobile Tabs */}
                            <div className="mb-4 flex gap-2 md:hidden">
                                <button
                                    onClick={() => setActiveTab('android')}
                                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                                        activeTab === 'android'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                                    }`}
                                >
                                    <Chrome className="h-4 w-4" />
                                    Android
                                </button>
                                <button
                                    onClick={() => setActiveTab('ios')}
                                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                                        activeTab === 'ios'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                                    }`}
                                >
                                    <Apple className="h-4 w-4" />
                                    iPhone / iPad
                                </button>
                            </div>

                            {/* Mobile Tab Content */}
                            <div className="md:hidden">
                                <div className="rounded-lg border border-border bg-background p-5">
                                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-secondary">
                                            <Smartphone className="h-4 w-4 text-primary" />
                                        </span>
                                        {activeTab === 'android' ? 'Android (Chrome)' : 'iPhone / iPad (Safari)'}
                                    </h3>
                                    <ol className="space-y-3">
                                        {steps[activeTab].map((step, i) => (
                                            <li key={i} className="flex items-start gap-3">
                                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                                                    {i + 1}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-medium text-foreground">
                                                        {step.title}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {step.desc}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            </div>

                            {/* Desktop Grid (side by side) */}
                            <div className="hidden gap-6 md:grid md:grid-cols-2">
                                {/* Android */}
                                <div className="rounded-lg border border-border bg-background p-5">
                                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-secondary">
                                            <Smartphone className="h-4 w-4 text-primary" />
                                        </span>
                                        Android (Chrome)
                                    </h3>
                                    <ol className="space-y-3">
                                        {steps.android.map((step, i) => (
                                            <li key={i} className="flex items-start gap-3">
                                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                                                    {i + 1}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-medium text-foreground">
                                                        {step.title}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {step.desc}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </div>

                                {/* iOS */}
                                <div className="rounded-lg border border-border bg-background p-5">
                                    <h3 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
                                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-secondary">
                                            <Smartphone className="h-4 w-4 text-primary" />
                                        </span>
                                        iPhone / iPad (Safari)
                                    </h3>
                                    <ol className="space-y-3">
                                        {steps.ios.map((step, i) => (
                                            <li key={i} className="flex items-start gap-3">
                                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                                                    {i + 1}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-medium text-foreground">
                                                        {step.title}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {step.desc}
                                                    </p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            </div>

                            <p className="mt-5 text-center text-xs text-muted-foreground">
                                Setelah di-install, antum bisa membuka Al-Quran Digital langsung dari ikon di layar utama HP — tanpa perlu buka browser lagi
                            </p>
                        </div>
                </section>
                <section className="mb-20">
                        <QuranWidget />
                </section>
            </Container>
        </>
    );
};

export default Index;

Index.layout = (page: React.ReactNode) => <BlogLayout breadcrumbs={breadcrumbs} children={page} />;
