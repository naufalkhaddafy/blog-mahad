import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, Bell, BookOpen, ShieldCheck, SmartphoneNfc, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GoldDivider } from './GoldDivider';

// SETTING PROMO AKTIF
// Pilih salah satu: 'quran', 'whatsapp', atau 'none' untuk menonaktifkan
const ACTIVE_PROMO = 'whatsapp' as 'quran' | 'whatsapp' | 'none';

export const QuranPromoModal = () => {
    const { site_settings } = usePage<{ site_settings?: { quran_promo_enabled?: string } }>().props;
    const isEnabledBySettings = site_settings?.quran_promo_enabled !== '0';
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (ACTIVE_PROMO === 'none' || !isEnabledBySettings) return;

        const dismissed = sessionStorage.getItem(`${ACTIVE_PROMO}-promo-dismissed`);
        if (!dismissed) {
            const timer = setTimeout(() => setOpen(true), 2200);
            return () => clearTimeout(timer);
        }
    }, [isEnabledBySettings]);

    const dismiss = () => {
        setOpen(false);
        if (ACTIVE_PROMO !== 'none') {
            sessionStorage.setItem(`${ACTIVE_PROMO}-promo-dismissed`, 'true');
        }
    };

    if (ACTIVE_PROMO === 'none' || !isEnabledBySettings) return null;

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) dismiss();
                else setOpen(v);
            }}
        >
            <DialogContent className="border-gold/50 bg-brand-deep text-brand-deep-foreground kis-arch-pattern max-h-[85dvh] overflow-y-auto p-6 shadow-xl sm:max-w-md sm:p-8 [&>button]:hidden">
                <DialogTitle className="sr-only">
                    {ACTIVE_PROMO === 'quran' ? 'Al-Quran Digital' : 'Channel WhatsApp'}
                </DialogTitle>

                <button
                    type="button"
                    aria-label="Tutup pemberitahuan"
                    onClick={dismiss}
                    className="border-brand-deep-foreground/20 text-brand-deep-foreground hover:border-gold hover:text-gold absolute top-4 right-4 z-20 inline-flex size-8 cursor-pointer items-center justify-center rounded-full border transition-colors"
                >
                    <X className="size-4" />
                </button>

                {ACTIVE_PROMO === 'quran' && (
                    <div className="flex flex-col items-center text-center">
                        <div className="border-gold/60 bg-gold/15 text-gold flex size-16 items-center justify-center rounded-xl border">
                            <BookOpen className="size-8" />
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                            <span className="bg-gold text-gold-foreground rounded-sm px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                                Baru
                            </span>
                            <span className="border-brand-deep-foreground/25 inline-flex items-center gap-1 rounded-sm border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase">
                                <ShieldCheck className="text-gold size-3" />
                                Tanpa Iklan
                            </span>
                        </div>

                        <h2 className="font-heading mt-4 text-2xl font-bold">Al-Quran Digital</h2>
                        <GoldDivider tone="brand" className="my-4 w-36" />

                        <p className="text-brand-deep-foreground/85 text-sm leading-relaxed">
                            Baca dan dengarkan Al-Quran langsung dari HP — gratis, tanpa iklan, dan
                            dapat dipasang di layar utama perangkat antum.
                        </p>

                        <div className="text-brand-deep-foreground/75 mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1">
                                <SmartphoneNfc className="text-gold size-3.5" /> Install PWA
                            </span>
                            <span>•</span>
                            <span>Terjemahan Lengkap</span>
                            <span>•</span>
                            <span>Murottal</span>
                        </div>

                        <div className="mt-6 flex w-full flex-col gap-2.5">
                            <Link
                                href="/al-quran"
                                onClick={dismiss}
                                className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex w-full items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-bold transition-colors"
                            >
                                Buka Al-Quran Digital
                                <ArrowRight className="size-4" />
                            </Link>
                            <button
                                type="button"
                                onClick={dismiss}
                                className="text-brand-deep-foreground/75 hover:text-brand-deep-foreground cursor-pointer py-2 text-xs font-medium transition-colors"
                            >
                                Nanti Saja
                            </button>
                        </div>
                    </div>
                )}

                {ACTIVE_PROMO === 'whatsapp' && (
                    <div className="flex flex-col items-center text-center">
                        <div className="border-gold/60 flex size-20 items-center justify-center rounded-xl border bg-white p-1.5">
                            <img
                                src="/assets/logo-kis-new.png"
                                className="h-full w-full object-contain"
                                alt="Logo Kajian Islam Sangatta"
                            />
                        </div>

                        <span className="bg-gold text-gold-foreground mt-5 inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                            <Bell className="size-3" />
                            Info Kajian Terbaru
                        </span>

                        <h2 className="font-heading mt-4 text-2xl font-bold">
                            Gabung Channel WhatsApp
                        </h2>
                        <GoldDivider tone="brand" className="my-4 w-36" />

                        <p className="text-brand-deep-foreground/85 text-sm leading-relaxed">
                            Dapatkan pemberitahuan jadwal kajian, dauroh, dan siaran langsung radio
                            langsung di WhatsApp antum. Gratis dan bebas spam.
                        </p>

                        <div className="mt-6 flex w-full flex-col gap-2.5">
                            <a
                                href="https://whatsapp.com/channel/0029Vb6el0O6WaKuf6lIDo32"
                                target="_blank"
                                rel="noreferrer"
                                onClick={dismiss}
                                className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex w-full items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-bold transition-colors"
                            >
                                Gabung Sekarang
                                <ArrowRight className="size-4" />
                            </a>
                            <button
                                type="button"
                                onClick={dismiss}
                                className="text-brand-deep-foreground/75 hover:text-brand-deep-foreground cursor-pointer py-2 text-xs font-medium transition-colors"
                            >
                                Nanti Saja
                            </button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
