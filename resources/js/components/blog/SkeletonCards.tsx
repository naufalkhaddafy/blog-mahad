import { Skeleton } from '../ui/skeleton';

export const SkeletonCardGrid = () => {
    return (
        <div className="border-border bg-card flex h-full w-full flex-col overflow-hidden rounded-2xl border">
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-5 w-12 rounded-full" />
                    </div>
                    <Skeleton className="size-8 rounded-full" />
                </div>
                <Skeleton className="mt-3 h-5 w-4/5" />
                <Skeleton className="mt-2 h-4 w-full" />
                <Skeleton className="mt-1.5 h-4 w-2/3" />
                <div className="border-border/70 mt-4 flex items-center gap-4 border-t pt-3.5">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-10" />
                </div>
            </div>
        </div>
    );
};

export const SkeletonCardList = () => {
    return (
        <div className="border-border bg-card flex w-full items-stretch gap-4 overflow-hidden rounded-2xl border p-3.5 sm:gap-5 sm:p-4">
            <Skeleton className="h-24 w-28 shrink-0 rounded-xl sm:h-28 sm:w-40 md:h-32 md:w-44" />
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="size-8 rounded-full" />
                </div>
                <Skeleton className="mt-2 h-5 w-4/5" />
                <Skeleton className="mt-2 hidden h-4 w-3/5 md:block" />
                <div className="mt-auto flex items-center gap-3 pt-2">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-10" />
                </div>
            </div>
        </div>
    );
};

export const SkeletonCardNoImage = () => {
    return (
        <div className="border-border bg-card rounded-2xl border p-5">
            <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="size-8 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-5 w-3/4" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-1.5 h-4 w-5/6" />
            <Skeleton className="mt-4 h-3.5 w-28" />
        </div>
    );
};

export const SkeletonPoster = () => {
    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="aspect-[4/5] w-full rounded-2xl" />
            ))}
        </div>
    );
};

export const SkeletonRadioCard = () => {
    return (
        <div className="border-border bg-card rounded-2xl border p-5">
            <div className="flex gap-4">
                <Skeleton className="size-16 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-4 w-20" />
                </div>
            </div>
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-1.5 h-4 w-3/4" />
        </div>
    );
};
