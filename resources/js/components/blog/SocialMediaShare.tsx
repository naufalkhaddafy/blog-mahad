import { PostProps } from '@/pages/Posts/Partials/Type';
import { usePage } from '@inertiajs/react';
import { Check, Link as LinkIcon, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    FacebookIcon,
    FacebookShareButton,
    TelegramIcon,
    TelegramShareButton,
    TwitterShareButton,
    WhatsappIcon,
    WhatsappShareButton,
    XIcon,
} from 'react-share';
import { toast } from 'sonner';

const SocialMediaShare = ({ post }: { post: PostProps }) => {
    const { props } = usePage<{ meta?: { url?: string }; ziggy?: { location?: string } }>();
    const shareUrl =
        props.meta?.url ||
        props.ziggy?.location ||
        (typeof window !== 'undefined' ? window.location.href : '');
    const [copied, setCopied] = useState(false);
    const [canNativeShare, setCanNativeShare] = useState(false);

    useEffect(() => {
        setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    }, []);

    const copyLink = () => {
        if (!shareUrl || typeof navigator === 'undefined') return;
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        toast.success('Tautan artikel disalin');
        setTimeout(() => setCopied(false), 2500);
    };

    const nativeShare = async () => {
        if (!shareUrl || !canNativeShare) return;
        try {
            await navigator.share({ title: post.title, url: shareUrl });
        } catch {
            // User canceled
        }
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            {canNativeShare && (
                <button
                    type="button"
                    aria-label="Bagikan melalui perangkat"
                    onClick={nativeShare}
                    className="border-border bg-card text-foreground hover:border-primary hover:text-primary inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors"
                >
                    <Share2 className="size-3.5" />
                    <span>Bagikan</span>
                </button>
            )}

            <TelegramShareButton url={shareUrl} title={post.title}>
                <TelegramIcon className="size-8 rounded-md transition-opacity hover:opacity-85" />
            </TelegramShareButton>

            <WhatsappShareButton url={shareUrl} title={post.title}>
                <WhatsappIcon className="size-8 rounded-md transition-opacity hover:opacity-85" />
            </WhatsappShareButton>

            <FacebookShareButton url={shareUrl}>
                <FacebookIcon className="size-8 rounded-md transition-opacity hover:opacity-85" />
            </FacebookShareButton>

            <TwitterShareButton url={shareUrl} title={post.title}>
                <XIcon className="size-8 rounded-md transition-opacity hover:opacity-85" />
            </TwitterShareButton>

            <button
                type="button"
                aria-label="Salin tautan artikel"
                onClick={copyLink}
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors"
            >
                {copied ? (
                    <>
                        <Check className="size-3.5" />
                        <span>Tersalin</span>
                    </>
                ) : (
                    <>
                        <LinkIcon className="size-3.5" />
                        <span>Salin Link</span>
                    </>
                )}
            </button>
        </div>
    );
};

export default SocialMediaShare;
