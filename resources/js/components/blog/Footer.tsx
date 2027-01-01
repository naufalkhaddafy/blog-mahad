import { asset } from '@/lib/utils';
import useRadio from '@/hooks/useRadio';
// @ts-ignore
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Instagram, MapPin, Send } from 'lucide-react';
import { Container } from '../Container';
import { GoldDivider } from './GoldDivider';

const footerLinkClass =
    'text-sm text-brand-deep-foreground/75 transition-colors duration-150 hover:text-gold';

export const Footer = () => {
    const year = new Date().getFullYear();
    const { channel } = useRadio();
    const { app_version } = usePage<{ app_version?: string }>().props;
    const hasPlayer = Boolean(channel.url || channel.file_path);

    return (
        <footer
            id="kontak"
            className={`bg-brand-deep border-gold/40 text-brand-deep-foreground kis-arch-pattern relative border-t transition-all duration-150 ${
                hasPlayer ? 'pb-28 sm:pb-24' : ''
            }`}
        >
            <Container className="max-w-7xl py-12 lg:py-16">
                <div className="grid gap-10 lg:grid-cols-12">
                    {/* Brand & Location Card */}
                    <div className="space-y-5 lg:col-span-5">
                        <div className="flex items-center gap-3">
                            <span className="border-gold/50 flex size-12 shrink-0 items-center justify-center rounded-xl border bg-white p-1">
                                <img
                                    src={asset('assets/logo-kis-new.png')}
                                    alt="Logo Kajian Islam Sangatta"
                                    className="h-full w-full object-contain"
                                    loading="lazy"
                                />
                            </span>
                            <div>
                                <h4 className="font-heading text-xl font-bold tracking-tight">
                                    Ma&apos;had Ibnu Katsir
                                </h4>
                                <p className="text-gold text-[11px] font-semibold tracking-[0.22em] uppercase">
                                    Kajian Islam Sangatta
                                </p>
                            </div>
                        </div>

                        <p className="text-brand-deep-foreground/75 max-w-md text-sm leading-relaxed">
                            Media dakwah Islam ilmiah untuk memperdalam pemahaman Al-Qur&apos;an dan
                            As-Sunnah sesuai pemahaman Salaf.
                        </p>

                        <div className="border-brand-deep-foreground/15 bg-[#052a18] max-w-md rounded-2xl border p-4">
                            <div className="flex items-start gap-2.5">
                                <MapPin className="text-gold mt-0.5 size-4 shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <p className="text-brand-deep-foreground text-xs font-semibold tracking-wider uppercase">
                                        Alamat Ma&apos;had
                                    </p>
                                    <p className="text-brand-deep-foreground/80 mt-1 text-sm leading-relaxed">
                                        Jl. Sawito Pinrang Kanal 3, Sangatta Utara, Kutai Timur,
                                        Kalimantan Timur 75683
                                    </p>
                                    <a
                                        href="https://maps.google.com/?q=Ma'had+Ibnu+Katsir+Sangatta"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-gold hover:text-gold/85 mt-2.5 inline-flex items-center gap-1 text-xs font-semibold transition-colors"
                                    >
                                        Buka di Google Maps
                                        <ArrowUpRight className="size-3.5" />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Columns */}
                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7 lg:pl-8">
                        <div className="space-y-4">
                            <h5 className="font-heading text-brand-deep-foreground text-base font-bold">
                                Jelajahi
                            </h5>
                            <ul className="space-y-2.5">
                                <li>
                                    <Link
                                        href="/belajar-islam?category=info-mahad"
                                        className={footerLinkClass}
                                    >
                                        Info Mahad
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/belajar-islam?category=info-taklim"
                                        className={footerLinkClass}
                                    >
                                        Info Kajian
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/radio-online" className={footerLinkClass}>
                                        Radio Online
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/audio" className={footerLinkClass}>
                                        Audio Kajian
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/al-quran" className={footerLinkClass}>
                                        Al-Quran Digital
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="space-y-4">
                            <h5 className="font-heading text-brand-deep-foreground text-base font-bold">
                                Pustaka
                            </h5>
                            <ul className="space-y-2.5">
                                <li>
                                    <Link
                                        href="/belajar-islam?category=artikel"
                                        className={footerLinkClass}
                                    >
                                        Artikel Ilmiah
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/belajar-islam?category=poster"
                                        className={footerLinkClass}
                                    >
                                        Poster Dakwah
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/belajar-islam?category=tanya-jawab"
                                        className={footerLinkClass}
                                    >
                                        Tanya Jawab
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/belajar-islam?category=e-book"
                                        className={footerLinkClass}
                                    >
                                        E-book
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/belajar-islam?sorting=popular"
                                        className={footerLinkClass}
                                    >
                                        Terpopuler
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="col-span-2 space-y-4 sm:col-span-1">
                            <h5 className="font-heading text-brand-deep-foreground text-base font-bold">
                                Kanal Resmi
                            </h5>
                            <div className="flex flex-col gap-2.5">
                                <a
                                    href="https://whatsapp.com/channel/0029Vb6el0O6WaKuf6lIDo32"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="border-brand-deep-foreground/15 hover:border-gold hover:text-gold inline-flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors"
                                >
                                    <span>Channel WhatsApp</span>
                                    <ArrowUpRight className="size-3.5" />
                                </a>
                                <a
                                    href="https://t.me/kajianislamsangatta"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="border-brand-deep-foreground/15 hover:border-gold hover:text-gold inline-flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <Send className="size-3.5" />
                                        Telegram
                                    </span>
                                    <ArrowUpRight className="size-3.5" />
                                </a>
                                <a
                                    href="https://www.instagram.com/galeripostersangatta"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="border-brand-deep-foreground/15 hover:border-gold hover:text-gold inline-flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <Instagram className="size-3.5" />
                                        Instagram
                                    </span>
                                    <ArrowUpRight className="size-3.5" />
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Divider */}
                <div className="mt-10 pt-4">
                    <GoldDivider tone="brand" className="mx-auto mb-6 max-w-sm" />
                    <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
                        <p className="font-heading text-brand-deep-foreground/90 text-sm italic">
                            Ambil dan sebarkan faedahnya
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 text-brand-deep-foreground/60 text-xs">
                            <span>
                                © {year} Yayasan Ibnu Katsir Kutai Timur · kajianislamsangatta.com
                            </span>
                            {app_version && (
                                <span
                                    title={`Versi aplikasi: ${app_version}`}
                                    className="border-gold/30 bg-[#052a18] text-gold/90 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium"
                                >
                                    {app_version}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </Container>
        </footer>
    );
};
