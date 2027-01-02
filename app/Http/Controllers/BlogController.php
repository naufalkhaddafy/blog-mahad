<?php

namespace App\Http\Controllers;

use App\Http\Resources\BannerResource;
use App\Http\Resources\PostResource;
use App\Http\Resources\PostSingleResource;
use App\Http\Resources\TagListResource;
use App\Models\Banner;
use App\Models\Category;
use App\Models\Post;
use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;


class BlogController extends Controller
{
    public function home()
    {
        $cached = Cache::remember('home:content:v2', 60, function () {
            $articleCategory = Category::where('name', 'Artikel')->first();
            $qnaCategory = Category::where('name', 'Tanya Jawab')->first();
            $posterCategory = Category::where('name', 'Poster')->first();
            $taklimCategory = Category::where('name', 'Info Taklim')->first();
            $daurohCategory = Category::where('name', 'Info Dauroh')->first();

            $post = Post::query()->with('user', 'category', 'tags')
                ->when($articleCategory, fn($q) => $q->where('category_id', $articleCategory->id))
                ->where('status', 'publish')
                ->latest()->take(4)->get();

            $jadwalKajian = Post::query()->with('user', 'category', 'tags')
                ->where('status', 'publish')
                ->where(function ($q) use ($taklimCategory, $daurohCategory) {
                    $categoryIds = collect([$taklimCategory, $daurohCategory])
                        ->filter()
                        ->pluck('id')
                        ->toArray();
                    $q->whereIn('category_id', $categoryIds);
                })
                ->latest()->take(6)->get();

            $qna = Post::query()->with('user', 'category', 'tags')
                ->when($qnaCategory, fn($q) => $q->where('category_id', $qnaCategory->id))
                ->where('status', 'publish')
                ->latest()->take(4)->get();

            $poster = Post::query()->with('user', 'category', 'tags')
                ->when($posterCategory, fn($q) => $q->where('category_id', $posterCategory->id))
                ->where('status', 'publish')
                ->latest()->take(10)->get();

            $banners = Banner::query()->where('status', true)->orderBy('order')->get();

            $recordings = \App\Models\Recording::with('channel')
                ->where('is_published', true)
                ->orderBy('created_at', 'desc')
                ->take(10)
                ->get()
                ->map(function ($rec) {
                    return [
                        'id' => $rec->id,
                        'title' => $rec->title,
                        'file_path' => $rec->file_path,
                        'file_size' => $rec->file_size,
                        'created_at' => $rec->created_at->toISOString(),
                        'channel' => $rec->channel ? ['name' => $rec->channel->name] : null,
                    ];
                })
                ->values()
                ->all();

            return compact('post', 'jadwalKajian', 'qna', 'poster', 'banners', 'recordings');
        });

        $liveChannels = \App\Models\Channel::whereNotIn('status', [\App\Enums\ChannelStatus::Unactive])->get()->map(function ($channel) {
            $keyName = \Illuminate\Support\Str::slug($channel->name);
            $keyRedisChannel = "shoutcast:channel:{$keyName}:last_data";
            $cachedData = \Illuminate\Support\Facades\Redis::get($keyRedisChannel);

            if ($cachedData) {
                return json_decode($cachedData, true);
            }
            return array_merge($channel->toArray(), [
                'currentlisteners' => 0,
                'servertitle' => null,
                'songtitle' => null,
            ]);
        });

        $activeSchedules = \App\Models\KajianSchedule::cachedTopUpcoming(5);

        return Inertia('Blogs/Home/Index', [
            'posts' => PostResource::collection($cached['post']),
            'jadwalKajian' => PostResource::collection($cached['jadwalKajian']),
            'qna' => PostResource::collection($cached['qna']),
            'poster' => PostResource::collection($cached['poster']),
            'banner' => BannerResource::collection($cached['banners']),
            'liveChannels' => $liveChannels,
            'recordings' => $cached['recordings'],
            'activeSchedules' => $activeSchedules,
            'prayerTimes' => $this->getPrayerTimes(),
            'meta' => (object) [
                'title' => 'Kajian Islam Sangatta - kajianislamsangatta.com',
                'description' => trim((string) \App\Models\SiteSetting::getValue('site_tagline', ''))
                    ?: "Kajian Islam Sangatta, Media belajar Islam untuk memperdalam pemahaman tentang Al-Qur'an dan As-Sunnah sesuai dengan pemahaman Salaf - kajianislamsangatta.com",
                'url' => url()->current(),
                'image' => asset('assets/logo-kis-share-new.png'),
                'type' => 'website',
            ],
        ]);
    }

    private function getPrayerTimes(): ?array
    {
        $nowWita = now('Asia/Makassar');
        $dateKey = $nowWita->format('Y-m-d');
        $cacheKey = "prayer:sangatta:2304:{$dateKey}";
        $latestKey = 'prayer:sangatta:2304:latest';

        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached;
        }

        try {
            $url = sprintf(
                'https://api.myquran.com/v2/sholat/jadwal/2304/%s/%s/%s',
                $nowWita->format('Y'),
                $nowWita->format('m'),
                $nowWita->format('d')
            );

            $response = Http::timeout(4)->acceptJson()->get($url);
            if ($response->successful() && $response->json('status') === true) {
                $jadwal = $response->json('data.jadwal');
                if (is_array($jadwal) && !empty($jadwal['subuh'])) {
                    $payload = [
                        'lokasi' => 'Sangatta, Kutai Timur',
                        'tanggal' => $jadwal['tanggal'] ?? $nowWita->translatedFormat('l, d/m/Y'),
                        'date' => $jadwal['date'] ?? $dateKey,
                        'imsak' => $jadwal['imsak'] ?? null,
                        'subuh' => $jadwal['subuh'] ?? null,
                        'terbit' => $jadwal['terbit'] ?? null,
                        'dhuha' => $jadwal['dhuha'] ?? null,
                        'dzuhur' => $jadwal['dzuhur'] ?? null,
                        'ashar' => $jadwal['ashar'] ?? null,
                        'maghrib' => $jadwal['maghrib'] ?? null,
                        'isya' => $jadwal['isya'] ?? null,
                    ];

                    Cache::put($cacheKey, $payload, now('Asia/Makassar')->endOfDay()->addHour());
                    Cache::put($latestKey, $payload, now()->addDays(7));

                    return $payload;
                }
            }
        } catch (\Throwable $e) {
            // Fall back to last cached schedule without failing homepage
        }

        $fallback = Cache::get($latestKey);
        return is_array($fallback) ? $fallback : null;
    }

    public function show(Post $post)
    {
        if ($post->status->value !== 'publish') {
            return abort(404, 'Afwan Postingan tidak ditemukan');
        }

        // Hindari mengubah updated_at agar lastmod sitemap & dateModified JSON-LD tetap akurat
        DB::table('posts')->where('id', $post->id)->increment('views');
        $post->views = (int) $post->views + 1;

        $previousPost = Post::whereRaw('created_at = (SELECT MAX(created_at) FROM posts WHERE created_at < ? AND category_id = ? AND status = "publish")', [$post->created_at, $post->category_id])
            ->first();

        $nextPost = Post::whereRaw('created_at = (SELECT MIN(created_at) FROM posts WHERE created_at > ? AND category_id = ? AND status = "publish")', [$post->created_at, $post->category_id])
            ->first();

        if (!$previousPost || !$nextPost) {
            $randomPost = Post::where('category_id', $post->category_id)
                ->where('status', 'publish')
                ->where('id', '!=', $post->id)
                ->when($previousPost, fn($query) => $query->where('id', '!=', $previousPost->id))
                ->when($nextPost, fn($query) => $query->where('id', '!=', $nextPost->id))
                ->inRandomOrder()
                ->first();

            if (!$previousPost) {
                $previousPost = $randomPost;
            } elseif (!$nextPost) {
                $nextPost = $randomPost;
            }
        }

        $relevantPosts = Post::where('status', 'publish')
            ->where('id', '!=', $post->id)
            ->where(function ($query) use ($post) {
                $query->where('category_id', $post->category_id)
                    ->orWhereHas('tags', function ($q) use ($post) {
                        $q->whereIn('name', $post->tags->pluck('name'));
                    });
            })
            ->latest()
            ->take(3)
            ->get();

        return Inertia('Blogs/Posts/Show', [
            'post' => PostSingleResource::make($post->load('user', 'category', 'tags')),
            'previousPost' => $previousPost ? PostResource::make($previousPost) : null,
            'nextPost' => $nextPost ? PostResource::make($nextPost) : null,
            'relevantPosts' => $relevantPosts->isNotEmpty() ? PostResource::collection($relevantPosts) : [],
            'meta' => (object)[
                'title' => $post->title,
                'description' => limitText($post->description, 160),
                'image' => $post->image ? url(Storage::url($post->image)) : asset('assets/logo-kis-share-new.png'),
                'url' => url()->current(),
                'type' => 'article',
                'published_at' => $post->created_at?->toIso8601String(),
                'updated_at' => $post->updated_at?->toIso8601String(),
                'author' => $post->user?->name ?? 'Kajian Islam Sangatta',
                'category' => $post->category?->name,
                'category_slug' => $post->category?->slug,
            ],

        ]);
    }


    public function list(Request $request)
    {
        $filters = $request->only(['search', 'sorting', 'category', 'tags']);

        $posts = Post::where('status', 'publish')
            ->with(['user', 'category', 'tags'])
            ->when($filters['search'] ?? null, fn($q, $search) => $q->where('title', 'like', "%$search%"))
            ->when(!empty($filters['category'] ?? null), function ($q) use ($filters) {
                $category = Category::where('slug', $filters['category'])->first();
                return $q->where('category_id', $category->id ?? null);
            })
            ->when($filters['sorting'] ?? null, function ($q, $sorting) {
                $sorting = strtolower((string) $sorting);
                if ($sorting === 'popular') {
                    return $q->orderBy('views', 'desc');
                }
                if (in_array($sorting, ['asc', 'desc'], true)) {
                    return $q->orderBy('created_at', $sorting);
                }
                return $q;
            })
            ->when(!empty($filters['tags'] ?? null), fn($q) => $q->whereHas('tags', fn($q) => $q->whereIn('tags.slug', explode(',', $filters['tags']))))
            ->latest()
            ->paginate(10)
            ->appends($filters);


        $meta = match ($filters['category'] ?? null) {
            'info-taklim' => (object)[
                'title' => 'Info Taklim',
                'description' => 'Dapatkan informasi Jadwal Kajian Islam Ilmiah di Kota Sangatta disini.'
            ],
            'audio' => (object)[
                'title' => 'Audio',
                'description' => 'Dengarkan dan Download audio kajian dari berbagai tema dan pembicara.',
            ],
            'e-book' => (object)[
                'title' => 'E-Book',
                'description' => 'Download dan baca buku/kitab seputar Islam secara gratis disini.',
            ],
            default => (object)[
                'title' => 'Belajar Islam',
                'description' => 'Kunjungi dan baca artikel seputar dunia Islam disini.',
            ]
        };

        $categories = Cache::remember('blog:categories:v1', 60, fn() => Category::all()->toArray());
        $tags = Cache::remember('blog:tags:v1', 60, fn() => TagListResource::collection(Tag::all())->resolve());

        return Inertia('Blogs/Posts/List', [
            'posts' => PostResource::collection($posts),
            'categories' => $categories,
            'tags' => $tags,
            'meta' => (object)[
                'title' => $meta->title . ' - Kajian Islam Sangatta',
                'description' => $meta->description,
                'url' => url()->current(),
                'image' => asset('assets/logo-kis-share-new.png'),
                'type' => 'website',
            ],
        ]);
    }

    public function quran()
    {
        return Inertia('Blogs/Quran/Index', [
            'meta' => (object) [
                'title' => 'Al-Quran Digital - Kajian Islam Sangatta',
                'description' => "Baca Al-Quran Digital terlengkap dengan terjemahan dan audio murottal tanpa iklan di Kajian Islam Sangatta.",
                'url' => url()->current(),
                'image' => asset('assets/logo-kis-share-new.png'),
                'type' => 'website',
            ],
        ]);
    }

    public function search(Request $request)
    {
        $query = mb_substr(trim((string) $request->input('q', '')), 0, 100);

        if (mb_strlen($query) < 2) {
            return response()->json([]);
        }

        $posts = Post::where('status', 'publish')
            ->with(['category'])
            ->where('title', 'like', "%{$query}%")
            ->latest()
            ->take(5)
            ->get()
            ->map(fn($post) => [
                'title' => $post->title,
                'slug' => $post->slug,
                'imageSrc' => $post->image ? asset(\Illuminate\Support\Facades\Storage::url($post->image)) : null,
                'category' => $post->category?->name,
                'created_at' => $post->created_at,
            ]);

        $recordings = \App\Models\Recording::where('is_published', true)
            ->where('title', 'like', "%{$query}%")
            ->latest()
            ->take(3)
            ->get()
            ->map(fn($rec) => [
                'title' => $rec->title,
                'slug' => 'audio?search=' . urlencode($rec->title),
                'imageSrc' => asset('assets/logo-kis-new.png'),
                'category' => 'Audio Kajian',
                'created_at' => $rec->created_at,
            ]);

        $results = collect($posts->toArray())
            ->merge(collect($recordings->toArray()))
            ->sortByDesc('created_at')
            ->values()
            ->map(function ($item) {
                $date = \Carbon\Carbon::parse($item['created_at']);
                $item['created_at'] = $date->diffInMonths() < 1
                    ? $date->diffForHumans()
                    : $date->translatedFormat('d F Y');
                return $item;
            });

        return response()->json($results);
    }
}
