import { PostProps } from '@/pages/Posts/Partials/Type';
import { usePage } from '@inertiajs/react';
import { Check, Link as LinkIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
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

const SocialMediaShare = ({ post }: { post: PostProps }) => {
    const { props } = usePage<{ meta?: { url?: string }; ziggy?: { location?: string } }>();
    const shareUrl =
        props.meta?.url ||
        props.ziggy?.location ||
        (typeof window !== 'undefined' ? window.location.href : '');
    const [copied, setCopied] = useState(false);

    const copyLink = () => {
        if (!shareUrl || typeof navigator === 'undefined') return;
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        toast.success('Tautan artikel disalin');
        setTimeout(() => setCopied(false), 2500);
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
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
