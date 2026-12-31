// @ts-ignore
import { Link } from '@inertiajs/react';
import { Instagram, Send } from 'lucide-react';
import { Container } from '../Container';

const EightPointStar = () => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="shrink-0 text-primary-foreground/40"
        aria-hidden="true"
    >
        <rect x="5" y="5" width="14" height="14" />
        <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" />
    </svg>
);

const hover = 'transition-colors duration-150 hover:text-primary-foreground/80';

export const Footer = () => {
    return (
        <footer className="bg-primary px-3 pt-10 text-primary-foreground">
            <Container>
                <div className="grid gap-10 py-5 lg:grid-cols-4 lg:gap-10">
                    <div className="flex flex-col flex-wrap gap-4 lg:col-span-2">
                        <h4 className="font-heading text-2xl font-bold">
                            Ma'had Ibnu Katsir
                        </h4>
                        <p className="max-w-96 text-sm text-primary-foreground/80">
                            Jalan Sawito Pinrang Kanal 3, Sangatta Utara, Kabupaten Kutai
                            Timur,Provinsi Kalimantan Timur, 75683
                        </p>
                        <div className="h-44 w-[300px] overflow-hidden rounded-lg border border-primary-foreground/20">
                            <iframe
                                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d53678.28191390308!2d117.56706906143756!3d0.506908226969185!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x320a4ae32e9e0abd%3A0xafd3f94aaa6cac94!2sMa&#39;had%20Ibnu%20Katsir!5e0!3m2!1sen!2sid!4v1741762385004!5m2!1sen!2sid"
                                width="auto"
                                height="300"
                                loading="lazy"
                                title="Lokasi Ma'had Ibnu Katsir di Google Maps"
                            ></iframe>
                        </div>
                    </div>
                    <div className="grid gap-6 lg:col-span-2 lg:grid-cols-3">
                        <div className="flex flex-col gap-4">
                            <h4 className="font-heading text-2xl font-bold">Tentang</h4>
                            <div>
                                <ul className="flex flex-col gap-4 text-primary-foreground/90">
                                    <li className={hover}>
                                        <Link href="belajar-islam?category=info-mahad">
                                            Info Mahad
                                        </Link>
                                    </li>
                                    <li className={hover}>
                                        <Link href="belajar-islam?category=info-taklim">
                                            Info Kajian
                                        </Link>
                                    </li>
                                    <li className={hover}>
                                        <Link href="audio">Audio</Link>
                                    </li>
                                    <li className={hover}>
                                        <Link href="belajar-islam?category=e-book">E-book</Link>
                                    </li>
                                </ul>
                            </div>
                        </div>
                        <div className="flex flex-col gap-4">
                            <h4 className="font-heading text-2xl font-bold">Kategori</h4>
                            <div>
                                <ul className="flex flex-col gap-4 text-primary-foreground/90">
                                    <li className={hover}>
                                        <Link href="belajar-islam?category=artikel">Artikel</Link>
                                    </li>
                                    <li className={hover}>
                                        <Link href="belajar-islam?category=poster">Poster</Link>
                                    </li>
                                    <li className={hover}>
                                        <Link href="belajar-islam?category=tanya-jawab">
                                            Tanya Jawab
                                        </Link>
                                    </li>
                                    <li className={hover}>
                                        <Link href="belajar-islam?sorting=popular">Populer</Link>
                                    </li>
                                </ul>
                            </div>
                        </div>
                        <div className="flex flex-col gap-4">
                            <h4 className="font-heading text-2xl font-bold">Sosial Media</h4>
                            <div>
                                <ul className="flex gap-4">
                                    <li>
                                        <a
                                            href="https://www.instagram.com/galeripostersangatta"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label="Instagram - kajiansangatta.com"
                                        >
                                            <Instagram className="size-5 transition-colors duration-150 hover:text-primary-foreground/80 md:size-6" />
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href="https://t.me/kajianislamsangatta"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label="Channe Telegram - kajiansangatta.com"
                                        >
                                            <Send className="size-5 transition-colors duration-150 hover:text-primary-foreground/80 md:size-6" />
                                        </a>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Footer Bottom Section */}
                <div className="mt-5 py-6">
                    <div className="mx-auto mb-6 flex max-w-md items-center justify-center gap-4">
                        <div className="h-px flex-1 bg-primary-foreground/20" />
                        <EightPointStar />
                        <div className="h-px flex-1 bg-primary-foreground/20" />
                    </div>

                    <div className="flex flex-col items-center gap-3 text-center">
                        <p className="text-sm font-light tracking-wide text-primary-foreground/70">
                            Ambil dan sebarkan faedahnya
                        </p>
                        <p className="text-[11px] text-primary-foreground/60">
                            © 2025 Yayasan Ibnu Katsir Kutai Timur, Semua konten boleh
                            disebarluaskan.
                        </p>
                    </div>
                </div>
            </Container>
        </footer>
    );
};
