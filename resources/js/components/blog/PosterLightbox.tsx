import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { PostProps } from '@/pages/Posts/Partials/Type';
import { Link } from '@inertiajs/react';
import { Download, ExternalLink, X } from 'lucide-react';

export const PosterLightbox = ({
    poster,
    onOpenChange,
}: {
    poster: PostProps | null;
    onOpenChange: (open: boolean) => void;
}) => {
    return (
        <Dialog open={Boolean(poster)} onOpenChange={onOpenChange}>
            <DialogContent className="border-border bg-card max-h-[92dvh] gap-0 overflow-hidden p-0 sm:max-w-2xl [&>button]:hidden">
                <DialogTitle className="sr-only">
                    {poster?.title || 'Preview Poster Dakwah'}
                </DialogTitle>

                {poster && (
                    <div className="flex max-h-[92dvh] flex-col">
                        {/* Header */}
                        <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
                            <p className="font-heading text-foreground line-clamp-1 text-sm font-bold sm:text-base">
                                {poster.title}
                            </p>
                            <button
                                type="button"
                                aria-label="Tutup pratinjau poster"
                                onClick={() => onOpenChange(false)}
                                className="text-muted-foreground hover:bg-secondary hover:text-foreground inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {/* Uncropped Poster Preview */}
                        <div className="bg-background/70 flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-5">
                            <img
                                src={poster.imageSrc}
                                alt={poster.title}
                                className="max-h-[65dvh] w-auto rounded-lg object-contain shadow-sm"
                            />
                        </div>

                        {/* Actions */}
                        <div className="border-border flex flex-wrap items-center justify-between gap-2.5 border-t px-4 py-3 sm:px-5">
                            <Link
                                href={route('blog.show', { post: poster.slug })}
                                onClick={() => onOpenChange(false)}
                                className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                            >
                                <ExternalLink className="size-3.5" />
                                Buka Halaman
                            </Link>
                            <a
                                href={poster.imageSrc}
                                download={`${poster.slug}.jpg`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
                            >
                                <Download className="size-3.5" />
                                Unduh Poster
                            </a>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
