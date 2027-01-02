<?php

namespace App\Http\Middleware;

use App\Models\Channel;
use App\Models\Post;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'app_version' => config('app.version', 'dev'),
            'site_settings' => fn () => \App\Models\SiteSetting::allCached(),
            'broadcast_schedules' => fn () => $request->is(
                'dashboard*', 'posts*', 'recordings*', 'channels*', 'schedules*',
                'backup*', 'log*', 'activity-logs*', 'system-health*', 'changelog*',
                'settings*', 'users*', 'roles*', 'permissions*', 'categories*',
                'tags*', 'live-stream*', 'visitors*', 'login', 'register',
            ) ? [] : array_map(static fn (array $s) => [
                'id' => $s['id'],
                'title' => $s['title'],
                'speaker' => $s['speaker'] ?? null,
                'kitab' => $s['kitab'] ?? null,
                'type' => $s['type'],
                'day_of_week' => $s['day_of_week'] ?? null,
                'schedule_date' => $s['schedule_date'] ?? null,
                'start_time' => $s['start_time'] ?? null,
                'end_time' => $s['end_time'] ?? null,
                'location' => $s['location'] ?? null,
                'maps_url' => null,
                'notes' => null,
            ], \App\Models\KajianSchedule::cachedTopUpcoming(3)),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'auth' => [
                'user' => $request->user(),
                'roles' => $request->user() ? $request->user()->getRoleNames() : [],
            ],
            'flash_message' => session('flash_message'),
            'radio_live' => Channel::where('status', 'live')->exists() ?? false,
            'pending_qna_count' => fn () => $request->user()
                ? Cache::remember('admin:pending_qna_count:v1', 30, fn () => Post::where('status', 'pending')->count())
                : 0,
            'ziggy' => fn () => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
            ],
        ];
    }
}
