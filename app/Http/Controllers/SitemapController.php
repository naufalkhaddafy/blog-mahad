<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\Recording;
use Carbon\Carbon;

class SitemapController extends Controller
{
    private function latestUpdateDate(): Carbon
    {
        $latestPost = Post::where('status', 'publish')->max('updated_at');
        $latestRecording = Recording::where('is_published', true)->max('updated_at');

        $dates = collect([$latestPost, $latestRecording])
            ->filter()
            ->map(fn ($d) => Carbon::parse($d));

        return $dates->isNotEmpty() ? $dates->max() : now();
    }

    public function index()
    {
        $latestUpdate = $this->latestUpdateDate();

        return response()
            ->view('sitemap-index', [
                'latestUpdate' => $latestUpdate,
            ])
            ->header('Content-Type', 'text/xml');
    }

    public function pages()
    {
        $fixedDate = $this->latestUpdateDate();

        return response()
            ->view('sitemap-pages', compact('fixedDate'))
            ->header('Content-Type', 'text/xml');
    }

    public function posts()
    {
        $posts = Post::query()
            ->where('status', 'publish')
            ->select('title', 'slug', 'updated_at', 'image', 'views')
            ->orderBy('updated_at', 'desc')
            ->get();

        return response()
            ->view('sitemap-posts', compact('posts'))
            ->header('Content-Type', 'text/xml');
    }
}
