import { GoldDivider } from '@/components/blog/GoldDivider';
import { asset } from '@/lib/utils';
import { Head, Link } from '@inertiajs/react';
import { BookOpen, Home } from 'lucide-react';

export default function ErrorPage({ status }: { status: number }) {
    const titleMap: Record<number, string> = {
        503: 'Layanan Sedang Pemeliharaan',
        500: 'Terjadi Gangguan Server',
        404: 'Halaman Tidak Ditemukan',
        403: 'Akses Ditolak',
    };

    const descMap: Record<number, string> = {
        503: 'Afwan, layanan sedang dalam perbaikan sementara. Silakan kunjungi kembali beberapa saat lagi.',
        500: 'Afwan, terjadi kendala pada server kami. Tim sedang berusaha menanganinya secepat mungkin.',
        404: 'Afwan, halaman yang antum cari tidak tersedia atau tautannya telah berpindah.',
        403: 'Afwan, antum tidak memiliki izin untuk membuka halaman ini.',
    };

    const heading = titleMap[status] || 'Terjadi Kesalahan';
    const description = descMap[status] || 'Afwan, terjadi kesalahan pada sistem.';

    return (
        <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center p-4">
            <Head title={`${status}: ${heading}`} />

            <div className="border-border bg-card w-full max-w-lg overflow-hidden rounded-3xl border p-8 text-center shadow-sm sm:p-10">
                <span className="mx-auto flex size-16 items-center justify-center rounded-2xl dark:bg-white dark:p-1">
                    <img
                        src={asset('assets/logo-kis-new.png')}
                        alt="Kajian Islam Sangatta"
                        className="h-full w-full object-contain"
                    />
                </span>

                <p className="font-heading text-gold-strong mt-6 text-6xl font-bold tracking-tight sm:text-7xl">
                    {status}
                </p>

                <h1 className="font-heading text-foreground mt-3 text-2xl font-bold">{heading}</h1>
                <GoldDivider className="mx-auto my-4 max-w-36" />
                <p className="text-muted-foreground mx-auto max-w-sm text-sm leading-relaxed sm:text-base">
                    {description}
                </p>

                <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
                    <Link
                        href="/"
                        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors"
                    >
                        <Home className="size-4" />
                        Kembali ke Beranda
                    </Link>
                    <Link
                        href="/belajar-islam"
                        className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex items-center justify-center gap-2 rounded-full border px-6 py-2.5 text-sm font-semibold transition-colors"
                    >
                        <BookOpen className="size-4" />
                        Jelajahi Artikel
                    </Link>
                </div>
            </div>

            <p className="text-muted-foreground mt-6 text-xs font-medium">
                Kajian Islam Sangatta · kajianislamsangatta.com
            </p>
        </div>
    );
}
