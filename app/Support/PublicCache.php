<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

class PublicCache
{
    public static function flush(): void
    {
        Cache::forget('home:content:v2');
        Cache::forget('home:schedules:v1');
        Cache::forget('home:schedules:v2');
        Cache::forget('blog:categories:v1');
        Cache::forget('blog:tags:v1');
        Cache::forget('admin:pending_qna_count:v1');
        Cache::forget('admin:server_health:v1');
        Cache::forget('admin:notifications:v1');
        Cache::forget('site:settings:v1');

        // Clear RSS cache for common configured/current site origins
        $origins = array_unique(array_filter([
            rtrim((string) url('/'), '/'),
            rtrim((string) config('app.url'), '/'),
        ]));
        foreach ($origins as $origin) {
            Cache::forget('rss:feed:v2:' . md5($origin));
        }
    }
}
