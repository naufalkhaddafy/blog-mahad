import { BannerProps } from '@/pages/Banner/Index';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { Autoplay, EffectFade, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

export const Banner = ({ bannerData }: { bannerData: BannerProps[] }) => {
    const swiperRef = useRef<SwiperType | null>(null);

    return (
        <div className="border-border/80 bg-brand-deep group relative h-full overflow-hidden rounded-2xl border shadow-sm">
            <Swiper
                onSwiper={(swiper) => {
                    swiperRef.current = swiper;
                }}
                pagination={{
                    dynamicBullets: true,
                    clickable: true,
                }}
                spaceBetween={0}
                loop={bannerData.length > 1}
                effect="fade"
                autoplay={
                    bannerData.length > 1
                        ? {
                              delay: 4500,
                              disableOnInteraction: false,
                          }
                        : false
                }
                modules={[Pagination, EffectFade, Autoplay]}
                className="kis-banner-swiper aspect-[16/9] h-full w-full lg:aspect-auto lg:min-h-[420px]"
            >
                {bannerData.map((value, index) => {
                    const content = (
                        <div className="relative h-full w-full">
                            <img
                                src={value.image}
                                alt={value.title}
                                className="h-full w-full object-cover"
                                loading={index === 0 ? 'eager' : 'lazy'}
                                decoding={index === 0 ? 'sync' : 'async'}
                                fetchPriority={index === 0 ? 'high' : 'auto'}
                            />
                            <div
                                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent"
                                aria-hidden="true"
                            />
                        </div>
                    );

                    return (
                        <SwiperSlide key={index} className="h-full">
                            {value.url ? (
                                <Link href={value.url} className="block h-full w-full">
                                    {content}
                                </Link>
                            ) : (
                                content
                            )}
                        </SwiperSlide>
                    );
                })}
            </Swiper>

            {bannerData.length > 1 && (
                <>
                    <button
                        type="button"
                        aria-label="Banner sebelumnya"
                        onClick={() => swiperRef.current?.slidePrev()}
                        className="absolute top-1/2 left-3 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-sm transition-all duration-150 group-hover:opacity-100 hover:bg-black/65 focus-visible:opacity-100"
                    >
                        <ChevronLeft className="size-5" />
                    </button>
                    <button
                        type="button"
                        aria-label="Banner berikutnya"
                        onClick={() => swiperRef.current?.slideNext()}
                        className="absolute top-1/2 right-3 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur-sm transition-all duration-150 group-hover:opacity-100 hover:bg-black/65 focus-visible:opacity-100"
                    >
                        <ChevronRight className="size-5" />
                    </button>
                </>
            )}
        </div>
    );
};
