import { useAppearance } from '@/hooks/use-appearance';
import useBookmark from '@/hooks/useBookmark';
import useRadio from '@/hooks/useRadio';
import { asset, getLimitTextContent } from '@/lib/utils';
// @ts-ignore
import { Link, usePage } from '@inertiajs/react';
import {
    Bookmark,
    BookOpenText,
    ChevronDown,
    Menu,
    Moon,
    Radio,
    Search,
    Sun,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Container } from '../Container';
import { Button } from '../ui/button';
import { EmptyPost } from './EmptyPost';
import { SearchModal } from './SearchModal';

interface NavSubItem {
    name: string;
    url: string;
}

interface NavItem {
    name: string;
    url: string;
    submenu: NavSubItem[];
    isNew?: boolean;
}

const dataNav: NavItem[] = [
    { name: 'Beranda', url: '/', submenu: [] },
    {
        name: 'Info Mahad',
        url: '',
        submenu: [
            { name: 'Berita & Info Mahad', url: '/belajar-islam?category=info-mahad' },
            { name: 'Alamat & Kontak', url: '/#kontak' },
        ],
    },
    {
        name: 'Info Kajian',
        url: '',
        submenu: [
            { name: 'Info Taklim', url: '/belajar-islam?category=info-taklim' },
            { name: 'Info Dauroh', url: '/belajar-islam?category=info-dauroh' },
        ],
    },
    {
        name: 'Belajar Islam',
        url: '',
        submenu: [
            { name: 'Artikel & Faedah', url: '/belajar-islam' },
            { name: 'Audio Kajian', url: '/audio' },
        ],
    },
    { name: 'Radio', url: '/radio-online', submenu: [] },
    { name: 'Al-Quran', url: '/al-quran', submenu: [], isNew: true },
];

export const Navbar = () => {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
    const [mobileDropdown, setMobileDropdown] = useState<number | null>(null);
    const { appearance, updateAppearance } = useAppearance('dark');
    const [openBookmark, setOpenBookmark] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const { url: currentUrl, props } = usePage<{ radio_live?: boolean }>();
    const { bookmarks, removeBoomark } = useBookmark();
    const { channel, anyLive } = useRadio();

    useEffect(() => {
        setMobileOpen(false);
        setOpenBookmark(false);
        setActiveDropdown(null);
    }, [currentUrl]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const isItemActive = (item: NavItem) => {
        if (item.url === '/') return currentUrl === '/';
        if (item.url && currentUrl.startsWith(item.url)) return true;
        return item.submenu.some((sub) => {
            if (!sub.url || sub.url.startsWith('/#')) return false;
            return currentUrl === sub.url || currentUrl.startsWith(sub.url.split('?')[0] + '?');
        });
    };

    const isAnyLive = anyLive ?? Boolean(props.radio_live);
    const showLivePill = isAnyLive && channel.status !== 'live';

    return (
        <Container className="max-w-7xl px-3 py-2.5 sm:px-6 lg:py-3">
            <nav className="flex items-center justify-between gap-3" aria-label="Navigasi utama">
                {/* Brand */}
                <div className="flex min-w-0 items-center gap-2">
                    <button
                        type="button"
                        aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
                        aria-expanded={mobileOpen}
                        className="text-foreground hover:bg-secondary inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors lg:hidden"
                        onClick={() => {
                            setMobileOpen(!mobileOpen);
                            setOpenBookmark(false);
                        }}
                    >
                        {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                    </button>

                    <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform duration-150 group-hover:scale-[1.03] sm:size-11 dark:bg-white dark:p-0.5">
                            <img
                                src={asset('assets/logo-kis-new.png')}
                                alt="Logo Kajian Islam Sangatta"
                                className="h-full w-full object-contain"
                            />
                        </span>
                        <div className="flex min-w-0 flex-col leading-tight">
                            <span className="font-heading text-foreground truncate text-sm font-bold tracking-tight sm:text-base lg:text-[17px]">
                                Kajian Islam
                            </span>
                            <span className="text-gold-strong flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.26em] uppercase">
                                <span className="bg-gold h-px w-2.5" aria-hidden="true" />
                                Sangatta
                            </span>
                        </div>
                    </Link>
                </div>

                {/* Desktop Nav */}
                <ul className="hidden items-center gap-0.5 lg:flex">
                    {dataNav.map((data, index) => {
                        const active = isItemActive(data);
                        const hasSub = data.submenu.length > 0;
                        const isOpen = activeDropdown === index;

                        return (
                            <li
                                key={data.name}
                                className="relative"
                                onMouseEnter={() => hasSub && setActiveDropdown(index)}
                                onMouseLeave={() => hasSub && setActiveDropdown(null)}
                            >
                                {hasSub ? (
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        onClick={() => setActiveDropdown(isOpen ? null : index)}
                                        className={`flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
                                            active
                                                ? 'bg-primary/10 text-primary font-semibold'
                                                : 'text-foreground/80 hover:bg-secondary hover:text-foreground'
                                        }`}
                                    >
                                        <span>{data.name}</span>
                                        <ChevronDown
                                            className={`size-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                                        />
                                    </button>
                                ) : (
                                    <Link
                                        href={data.url}
                                        className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-150 ${
                                            active
                                                ? 'bg-primary text-primary-foreground font-semibold'
                                                : 'text-foreground/80 hover:bg-secondary hover:text-foreground'
                                        }`}
                                    >
                                        <span>{data.name}</span>
                                        {data.isNew && (
                                            <span
                                                className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-wide ${
                                                    active
                                                        ? 'bg-gold text-gold-foreground'
                                                        : 'bg-gold/20 text-gold-strong'
                                                }`}
                                            >
                                                NEW
                                            </span>
                                        )}
                                    </Link>
                                )}

                                {hasSub && (
                                    <div
                                        className={`absolute top-full left-0 z-40 w-52 pt-2 transition-all duration-150 ${
                                            isOpen
                                                ? 'visible translate-y-0 opacity-100'
                                                : 'pointer-events-none invisible -translate-y-1 opacity-0'
                                        }`}
                                    >
                                        <div className="border-border bg-card overflow-hidden rounded-xl border p-1.5 shadow-lg">
                                            {data.submenu.map((sub) => (
                                                <Link
                                                    key={sub.name}
                                                    href={sub.url}
                                                    onClick={() => setActiveDropdown(null)}
                                                    className="text-card-foreground hover:bg-secondary hover:text-primary block rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                                                >
                                                    {sub.name}
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>

                {/* Right Actions */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {showLivePill && (
                        <Link
                            href="/radio-online"
                            className="bg-brand-deep text-brand-deep-foreground border-gold/40 hover:border-gold inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3"
                        >
                            <span className="bg-gold size-2 rounded-full" aria-hidden="true" />
                            <Radio className="text-gold hidden size-3.5 sm:block" />
                            <span>LIVE</span>
                        </Link>
                    )}

                    {/* Search Pill on Desktop / Icon on Mobile */}
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        aria-label="Cari kajian atau artikel (Ctrl+K)"
                        className="border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-2.5 text-xs font-medium transition-colors sm:px-3.5"
                    >
                        <Search className="size-4" />
                        <span className="hidden xl:inline">Cari kajian...</span>
                        <kbd className="border-border bg-secondary text-muted-foreground hidden rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold xl:inline-block">
                            ⌘K
                        </kbd>
                    </button>
                    <SearchModal open={searchOpen} onOpenChange={setSearchOpen} />

                    {/* Bookmarks */}
                    <div className="relative">
                        <button
                            type="button"
                            aria-label="Daftar bacaan tersimpan"
                            aria-expanded={openBookmark}
                            onClick={() => {
                                setOpenBookmark(!openBookmark);
                                setMobileOpen(false);
                            }}
                            className="border-border bg-card text-foreground hover:border-primary/40 hover:text-primary relative inline-flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors"
                        >
                            <Bookmark className="size-4" />
                            {bookmarks.length > 0 && (
                                <span className="bg-gold text-gold-foreground absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold">
                                    {bookmarks.length}
                                </span>
                            )}
                        </button>

                        {openBookmark && (
                            <>
                                <div
                                    className="fixed inset-0 z-40 bg-black/40 md:bg-transparent"
                                    onClick={() => setOpenBookmark(false)}
                                />
                                <div className="border-border bg-card fixed top-16 right-3 left-3 z-50 overflow-hidden rounded-2xl border shadow-xl md:absolute md:top-12 md:right-0 md:left-auto md:w-[420px]">
                                    <div className="border-border flex items-center justify-between border-b px-4 py-3.5">
                                        <div>
                                            <p className="font-heading text-foreground text-sm font-bold">
                                                Daftar Bacaan
                                            </p>
                                            <p className="text-muted-foreground text-xs">
                                                {bookmarks.length} artikel tersimpan
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label="Tutup daftar bacaan"
                                            onClick={() => setOpenBookmark(false)}
                                            className="text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-full"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    </div>

                                    <div className="custom-scrollbar max-h-80 overflow-y-auto p-3">
                                        {bookmarks.length > 0 ? (
                                            <div className="space-y-2">
                                                {bookmarks.map((data) => (
                                                    <div
                                                        key={data.slug}
                                                        className="border-border hover:bg-secondary/60 flex items-center gap-3 rounded-xl border p-2 transition-colors"
                                                    >
                                                        <Link
                                                            href={route('blog.show', {
                                                                post: data.slug,
                                                            })}
                                                            onClick={() => setOpenBookmark(false)}
                                                            className="flex min-w-0 flex-1 items-center gap-3"
                                                        >
                                                            <img
                                                                src={data.image}
                                                                alt={data.title}
                                                                loading="lazy"
                                                                className="h-14 w-20 shrink-0 rounded-lg object-cover"
                                                            />
                                                            <p className="font-heading text-foreground line-clamp-2 text-xs font-semibold sm:text-sm">
                                                                {getLimitTextContent(data.title, 90)}
                                                            </p>
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            aria-label={`Hapus ${data.title} dari daftar bacaan`}
                                                            onClick={() => removeBoomark(data.slug)}
                                                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="py-4 text-center">
                                                <EmptyPost className="py-4">
                                                    Belum ada artikel yang disimpan.
                                                </EmptyPost>
                                                <Button
                                                    className="bg-primary text-primary-foreground hover:bg-primary/90 mt-2 w-full rounded-full"
                                                    asChild
                                                >
                                                    <Link
                                                        href="/belajar-islam"
                                                        onClick={() => setOpenBookmark(false)}
                                                    >
                                                        <BookOpenText className="size-4" />
                                                        Jelajahi Artikel
                                                    </Link>
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Theme Toggle */}
                    <button
                        type="button"
                        aria-label={
                            appearance === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
                        }
                        onClick={() => updateAppearance(appearance === 'dark' ? 'light' : 'dark')}
                        className="border-border bg-card text-foreground hover:border-primary/40 hover:text-primary inline-flex size-9 cursor-pointer items-center justify-center rounded-full border transition-colors"
                    >
                        {appearance === 'dark' ? (
                            <Sun className="size-4" />
                        ) : (
                            <Moon className="size-4" />
                        )}
                    </button>
                </div>
            </nav>

            {/* Mobile Menu */}
            {mobileOpen && (
                <div className="border-border bg-card mt-3 overflow-hidden rounded-2xl border p-2 shadow-lg lg:hidden">
                    <div className="flex flex-col divide-y divide-border/60">
                        {dataNav.map((data, index) => {
                            const hasSub = data.submenu.length > 0;
                            const isSubOpen = mobileDropdown === index;
                            const active = isItemActive(data);

                            return (
                                <div key={data.name} className="py-1">
                                    {hasSub ? (
                                        <button
                                            type="button"
                                            aria-expanded={isSubOpen}
                                            onClick={() =>
                                                setMobileDropdown(isSubOpen ? null : index)
                                            }
                                            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                                                active
                                                    ? 'text-primary'
                                                    : 'text-foreground hover:bg-secondary'
                                            }`}
                                        >
                                            <span>{data.name}</span>
                                            <ChevronDown
                                                className={`size-4 transition-transform duration-150 ${isSubOpen ? 'rotate-180' : ''}`}
                                            />
                                        </button>
                                    ) : (
                                        <Link
                                            href={data.url}
                                            onClick={() => setMobileOpen(false)}
                                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                                                active
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-foreground hover:bg-secondary'
                                            }`}
                                        >
                                            <span className="flex items-center gap-2">
                                                {data.name}
                                                {data.isNew && (
                                                    <span className="bg-gold text-gold-foreground rounded-full px-1.5 py-0.5 text-[9px] leading-none font-bold">
                                                        NEW
                                                    </span>
                                                )}
                                            </span>
                                        </Link>
                                    )}

                                    {hasSub && isSubOpen && (
                                        <div className="mt-1 space-y-0.5 pl-4">
                                            {data.submenu.map((sub) => (
                                                <Link
                                                    key={sub.name}
                                                    href={sub.url}
                                                    onClick={() => setMobileOpen(false)}
                                                    className="text-muted-foreground hover:text-primary block rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                                                >
                                                    {sub.name}
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </Container>
    );
};
