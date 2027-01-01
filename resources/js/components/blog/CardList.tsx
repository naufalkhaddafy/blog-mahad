import useBookmark from '@/hooks/useBookmark';
import { getLimitTextContent } from '@/lib/utils';
import { PostProps } from '@/pages/Posts/Partials/Type';
import { BookmarkCheck, BookmarkPlus, ChartLine, Clock } from 'lucide-react';
import Badge from './Badge';

export const CardList = ({ dataPost }: { dataPost: PostProps }) => {
    const { bookmarks, addBookmark, removeBoomark } = useBookmark();
    const isBookmarked = bookmarks.some((item) => item.slug === dataPost.slug);

    return (
        <article className="group border-border bg-card hover:border-primary/45 flex w-full cursor-pointer items-stretch gap-4 overflow-hidden rounded-2xl border p-3.5 transition-all duration-150 hover:shadow-sm sm:gap-5 sm:p-4">
            <div className="bg-secondary h-24 w-28 shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-40 md:h-32 md:w-44">
                <img
                    src={dataPost.imageSrc}
                    alt={dataPost.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                />
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="gold">{dataPost.category?.name || 'Artikel'}</Badge>
                        {dataPost.tags?.slice(0, 2).map((tag, index) => (
                            <Badge key={index} className="hidden sm:inline-flex">
                                {tag.label}
                            </Badge>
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

                <h3 className="font-heading text-foreground group-hover:text-primary mt-1.5 line-clamp-2 text-sm leading-snug font-bold transition-colors sm:text-base md:text-lg">
                    <span className="kis-editorial-title">
                        {getLimitTextContent(dataPost.title, 100)}
                    </span>
                </h3>

                <p className="text-muted-foreground mt-1 line-clamp-2 hidden text-sm leading-relaxed md:block">
                    {getLimitTextContent(dataPost.description, 120)}
                </p>

                <div className="text-muted-foreground mt-auto flex items-center gap-3.5 pt-2 text-[11px] sm:text-xs">
                    <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {dataPost.created_at}
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <ChartLine className="size-3.5" />
                        {dataPost.views}
                    </span>
                </div>
            </div>
        </article>
    );
};
