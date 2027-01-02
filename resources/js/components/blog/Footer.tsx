import { asset } from '@/lib/utils';
import useRadio from '@/hooks/useRadio';
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Instagram, Mail, MapPin, Phone, Send, Youtube } from 'lucide-react';
import { Container } from '../Container';
import { GoldDivider } from './GoldDivider';

interface SiteSettingsProps {
    site_name?: string;
    site_tagline?: string;
    contact_whatsapp?: string;
    contact_email?: string;
    social_instagram?: string;
    social_youtube?: string;
    social_telegram?: string;
    whatsapp_channel_url?: string;
    stream_youtube_url?: string;
}

const buildWhatsappHref = (value: string): string => {
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    const digits = trimmed.replace(/\D+/g, '');
    if (!digits) return '';
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
};

const footerLinkClass =
    'text-sm text-brand-deep-foreground/75 transition-colors duration-150 hover:text-gold';

export const Footer = () => {
    const year = new Date().getFullYear();
    const { channel } = useRadio();
    const { app_version, site_settings } = usePage<{
        app_version?: string;
        site_settings?: SiteSettingsProps;
    }>().props;
    const hasPlayer = Boolean(channel.url || channel.file_path);

    const siteName = site_settings?.site_name?.trim() || 'Kajian Islam Sangatta';
    const siteTagline =
        site_settings?.site_tagline?.trim() ||
        "Media dakwah Islam ilmiah untuk memperdalam pemahaman Al-Qur'an dan As-Sunnah sesuai pemahaman Salaf.";
    const contactEmail = (site_settings?.contact_email ?? '').trim();
    const contactWhatsappRaw = (site_settings?.contact_whatsapp ?? '').trim();
    const contactWhatsappHref = contactWhatsappRaw ? buildWhatsappHref(contactWhatsappRaw) : '';
    const telegramUrl =
        (site_settings?.social_telegram ?? '').trim() || 'https://t.me/kajianislamsangatta';
    const whatsappChannelUrl =
        (site_settings?.whatsapp_channel_url ?? '').trim() ||
        'https://whatsapp.com/channel/0029Vb6el0O6WaKuf6lIDo32';
    const instagramUrl =
        (site_settings?.social_instagram ?? '').trim() ||
        'https://www.instagram.com/galeripostersangatta';
    const youtubeUrl = (site_settings?.social_youtube ?? '').trim();
    const streamYoutubeUrl = (site_settings?.stream_youtube_url ?? '').trim();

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
                                    alt={`Logo ${siteName}`}
                                    className="h-full w-full object-contain"
                                    loading="lazy"
                                />
                            </span>
                            <div>
                                <h4 className="font-heading text-xl font-bold tracking-tight">
                                    Ma&apos;had Ibnu Katsir
                                </h4>
                                <p className="text-gold text-[11px] font-semibold tracking-[0.22em] uppercase">
                                    {siteName}
                                </p>
                            </div>
                        </div>

                        <p className="text-brand-deep-foreground/75 max-w-md text-sm leading-relaxed">
                            {siteTagline}
                        </p>

                        <div className="border-brand-deep-foreground/15 bg-[#052a18] max-w-md space-y-3 rounded-2xl border p-4">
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

                            {(contactWhatsappHref || contactEmail) && (
                                <div className="border-brand-deep-foreground/10 space-y-2 border-t pt-3 text-xs">
                                    {contactWhatsappHref && (
                                        <a
                                            href={contactWhatsappHref}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-brand-deep-foreground/80 hover:text-gold flex items-center gap-2 transition-colors"
                                        >
                                            <Phone className="text-gold size-3.5 shrink-0" />
                                            <span>
                                                {/^https?:\/\//i.test(contactWhatsappRaw)
                                                    ? 'WhatsApp Admin'
                                                    : contactWhatsappRaw}
                                            </span>
                                        </a>
                                    )}
                                    {contactEmail && (
                                        <a
                                            href={`mailto:${contactEmail}`}
                                            className="text-brand-deep-foreground/80 hover:text-gold flex items-center gap-2 break-all transition-colors"
                                        >
                                            <Mail className="text-gold size-3.5 shrink-0" />
                                            <span>{contactEmail}</span>
                                        </a>
                                    )}
                                </div>
                            )}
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
                                    <Link href="/jadwal-kajian" className={footerLinkClass}>
                                        Jadwal Kajian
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
                                    href={whatsappChannelUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="border-brand-deep-foreground/15 hover:border-gold hover:text-gold inline-flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors"
                                >
                                    <span>Channel WhatsApp</span>
                                    <ArrowUpRight className="size-3.5" />
                                </a>
                                <a
                                    href={telegramUrl}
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
                                    href={instagramUrl}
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
                                {youtubeUrl && (
                                    <a
                                        href={youtubeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="border-brand-deep-foreground/15 hover:border-gold hover:text-gold inline-flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors"
                                    >
                                        <span className="inline-flex items-center gap-2">
                                            <Youtube className="size-3.5" />
                                            YouTube
                                        </span>
                                        <ArrowUpRight className="size-3.5" />
                                    </a>
                                )}
                                {streamYoutubeUrl && streamYoutubeUrl !== youtubeUrl && (
                                    <a
                                        href={streamYoutubeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="border-brand-deep-foreground/15 hover:border-gold hover:text-gold inline-flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors"
                                    >
                                        <span className="inline-flex items-center gap-2">
                                            <Youtube className="size-3.5" />
                                            Live YouTube
                                        </span>
                                        <ArrowUpRight className="size-3.5" />
                                    </a>
                                )}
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
