<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

class FeedController extends Controller
{
    public function index()
    {
        $siteUrl = url('/');
        $cacheKey = 'rss:feed:v2:' . md5($siteUrl);

        $xml = Cache::remember($cacheKey, 120, function () use ($siteUrl) {
            $posts = Post::query()
                ->with(['category', 'user'])
                ->where('status', 'publish')
                ->latest()
                ->take(20)
                ->get()
                ->map(function (Post $post) {
                    $image = $post->image ? url(Storage::url($post->image)) : null;
                    $ext = $image ? strtolower(pathinfo((string) parse_url($image, PHP_URL_PATH), PATHINFO_EXTENSION)) : '';
                    $mime = match ($ext) {
                        'png' => 'image/png',
                        'webp' => 'image/webp',
                        'gif' => 'image/gif',
                        default => 'image/jpeg',
                    };

                    return [
                        'title' => $post->title,
                        'url' => route('blog.show', ['post' => $post->slug]),
                        'description' => limitText($post->description, 320),
                        'author' => $post->user?->name ?? 'Kajian Islam Sangatta',
                        'category' => $post->category?->name ?? 'Artikel',
                        'pubDate' => $post->created_at?->toRssString() ?? now()->toRssString(),
                        'image' => $image,
                        'imageType' => $mime,
                    ];
                });

            $lastBuildDate = $posts->first()['pubDate'] ?? now()->toRssString();

            return view('rss', [
                'posts' => $posts,
                'lastBuildDate' => $lastBuildDate,
                'siteUrl' => $siteUrl,
                'feedUrl' => url('/feed.xml'),
            ])->render();
        });

        return response($xml, 200, [
            'Content-Type' => 'application/rss+xml; charset=UTF-8',
        ]);
    }
}
