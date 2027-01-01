import useRadio from '@/hooks/useRadio';
import { Link, usePage } from '@inertiajs/react';
import { Headphones } from 'lucide-react';
import { Container } from '../Container';

const NotifLive = () => {
    const { radio_live } = usePage().props as { radio_live?: boolean };
    const { channel } = useRadio();

    if (!radio_live || channel.status === 'live') {
        return null;
    }

    return (
        <div className="border-gold/30 bg-[#042415] text-brand-deep-foreground border-b py-1.5">
            <Container className="max-w-6xl">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span
                            className="bg-gold ring-gold/30 inline-flex size-2 shrink-0 rounded-full ring-2"
                            aria-hidden="true"
                        />
                        <p className="truncate text-xs font-medium lg:text-[13px]">
                            Siaran kajian <strong className="text-gold font-semibold">Live Streaming</strong> sedang berlangsung
                        </p>
                    </div>
                    <Link
                        href="/radio-online"
                        className="bg-gold text-gold-foreground hover:bg-gold/90 inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 sm:text-xs"
                    >
                        <Headphones className="size-3.5" />
                        <span>Simak</span>
                    </Link>
                </div>
            </Container>
        </div>
    );
};

export default NotifLive;
