import useBookmark from '@/hooks/useBookmark';
import { getLimitTextContent } from '@/lib/utils';
import { PostProps } from '@/pages/Posts/Partials/Type';
import { BookmarkCheck, BookmarkPlus, ChartLine, Clock } from 'lucide-react';
import Badge from './Badge';

export const CardGrid = ({ dataPost }: { dataPost: PostProps }) => {
    const { bookmarks, addBookmark, removeBoomark } = useBookmark();
    const isBookmarked = bookmarks.some((item) => item.slug === dataPost.slug);

    return (
        <article className="group border-border bg-card hover:border-primary/45 flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm">
            <div className="bg-secondary aspect-[16/10] w-full overflow-hidden">
                <img
                    src={dataPost.imageSrc}
                    alt={dataPost.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                />
            </div>

            <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="gold">{dataPost.category?.name || 'Artikel'}</Badge>
                        {dataPost.tags?.slice(0, 2).map((tag, index) => (
                            <Badge key={index}>{tag.label}</Badge>
                        ))}
                    </div>
                    <button
                        type="button"
                        aria-label={isBookmarked ? 'Hapus dari daftar bacaan' : 'Simpan artikel'}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (isBookmarked) {
                                removeBoomark(dataPost.slug);
                            } else {
                                addBookmark({
                                    slug: dataPost.slug,
                                    title: dataPost.title,
                                    image: dataPost.imageSrc,
                                });
                            }
                        }}
                        className="text-muted-foreground hover:bg-secondary hover:text-primary inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
                    >
                        {isBookmarked ? (
                            <BookmarkCheck className="text-primary size-4" />
                        ) : (
                            <BookmarkPlus className="size-4" />
                        )}
                    </button>
                </div>

                <h3 className="font-heading text-foreground group-hover:text-primary mt-3 line-clamp-2 text-lg leading-snug font-bold transition-colors">
                    <span className="kis-editorial-title">
                        {getLimitTextContent(dataPost.title, 100)}
                    </span>
                </h3>

                <p className="text-muted-foreground mt-2 line-clamp-2 text-sm leading-relaxed">
                    {getLimitTextContent(dataPost.description, 120)}
                </p>

                <div className="border-border/70 text-muted-foreground mt-auto flex items-center gap-4 border-t pt-3.5 text-xs">
                    <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        {dataPost.created_at}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <ChartLine className="size-3.5" />
                        {dataPost.views}
                    </span>
                </div>
            </div>
        </article>
    );
};
