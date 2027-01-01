import useRadio from '@/hooks/useRadio';
import useScroll from '@/hooks/useScroll';
import { ChevronUp } from 'lucide-react';
import { useEffect, useState } from 'react';

export const ScrollUp = () => {
    const { completion } = useScroll();
    const { channel } = useRadio();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(completion > 12);
    }, [completion]);

    if (!visible) return null;

    const hasPlayer = Boolean(channel.url || channel.file_path);

    return (
        <button
            type="button"
            aria-label="Kembali ke atas"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={`bg-brand-deep border-gold/50 text-brand-deep-foreground hover:bg-primary fixed right-4 z-40 flex size-10 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-all duration-150 sm:right-6 ${
                hasPlayer ? 'bottom-28 sm:bottom-24' : 'bottom-5 sm:bottom-6'
            }`}
        >
            <ChevronUp className="size-5" />
        </button>
    );
};
