<?php

namespace App\Observers;

use App\Models\Post;
use App\Support\PublicCache;

class PostObserver
{
    /**
     * Handle the Post "created" event.
     */
    public function creating(Post $post): void
    {
        $post->slug = str()->slug($post->title);
    }

    /**
     * Handle the Post "updated" event.
     */
    public function updating(Post $post): void
    {
        $post->slug = str()->slug($post->title);
    }

    /**
     * Handle the Post "saved" event.
     */
    public function saved(Post $post): void
    {
        PublicCache::flush();
    }

    /**
     * Handle the Post "deleted" event.
     */
    public function deleted(Post $post): void
    {
        PublicCache::flush();
    }

    /**
     * Handle the Post "restored" event.
     */
    public function restored(Post $post): void
    {
        PublicCache::flush();
    }

    /**
     * Handle the Post "force deleted" event.
     */
    public function forceDeleted(Post $post): void
    {
        PublicCache::flush();
    }
}
