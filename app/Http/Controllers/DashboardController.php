<?php

namespace App\Http\Controllers;

use App\Enums\ChannelStatus;
use App\Models\Banner;
use App\Models\Category;
use App\Models\Channel;
use App\Models\PageVisit;
use App\Models\Post;
use App\Models\Recording;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

class DashboardController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        $qna = Category::where('slug', 'tanya-jawab')->first();

        // Page Visit Statistics
        $today = Carbon::today()->toDateString();
        $weekAgo = Carbon::now()->subDays(7)->toDateString();

        // Period filter (1d, 7d, 30d, 365d)
        $period = $request->input('period', '7d');
        $periodDays = match ($period) {
            '1d' => 0,
            '30d' => 30,
            '365d' => 365,
            default => 7,
        };
        $periodStart = Carbon::now()->subDays($periodDays)->toDateString();

        $visitsToday = PageVisit::where('visited_date', $today)->count();
        $visitsWeek = PageVisit::where('visited_date', '>=', $weekAgo)->count();
        $visitsTotal = PageVisit::count();

        // Top 5 halaman paling banyak dikunjungi (berdasarkan period)
        $topPages = PageVisit::where('visited_date', '>=', $periodStart)
            ->selectRaw('url, count(*) as total_views')
            ->groupBy('url')
            ->orderByDesc('total_views')
            ->limit(5)
            ->get()
            ->map(function ($item) {
                $parsed = parse_url($item->url);
                $item->path = $parsed['path'] ?? '/';
                return $item;
            });

        // Data kunjungan untuk chart (berdasarkan period)
        $dailyVisits = PageVisit::where('visited_date', '>=', $periodStart)
            ->selectRaw('visited_date, count(*) as total_views')
            ->groupBy('visited_date')
            ->orderBy('visited_date')
            ->get();

        // Live radio channels status from Redis
        $channelStatuses = Channel::whereNotIn('status', [ChannelStatus::Unactive])
            ->get()
            ->map(function (Channel $ch) {
                $keyName = Str::slug($ch->name);
                $cached = null;
                try {
                    $raw = Redis::get("shoutcast:channel:{$keyName}:last_data");
                    $cached = $raw ? json_decode($raw, true) : null;
                } catch (\Throwable $e) {
                    $cached = null;
                }

                return [
                    'id' => $ch->id,
                    'name' => $ch->name,
                    'status' => $cached['status'] ?? $ch->status->value,
                    'listeners' => (int) ($cached['currentlisteners'] ?? 0),
                    'songtitle' => $cached['songtitle'] ?? $cached['servertitle'] ?? null,
                ];
            });

        // Server health snapshot (cached 60s)
        $serverHealth = Cache::remember('admin:server_health:v1', 60, function () {
            $storagePath = storage_path('app/public');
            $diskFree = @disk_free_space($storagePath) ?: 0;
            $diskTotal = @disk_total_space($storagePath) ?: 0;

            $latestBackup = null;
            $backupRoot = storage_path('app/backups');
            if (is_dir($backupRoot)) {
                $dirs = array_filter(scandir($backupRoot) ?: [], fn ($d) => $d !== '.' && $d !== '..' && is_dir("{$backupRoot}/{$d}"));
                rsort($dirs);
                $latestBackup = $dirs[0] ?? null;
            }

            return [
                'disk_free_bytes' => $diskFree,
                'disk_total_bytes' => $diskTotal,
                'recordings_count' => Recording::count(),
                'recordings_published' => Recording::where('is_published', true)->count(),
                'recordings_bytes' => (int) Recording::sum('file_size'),
                'trashed_posts' => Post::onlyTrashed()->count(),
                'latest_backup' => $latestBackup,
            ];
        });

        // Recent content activity (no migration needed)
        $recentPosts = Post::with(['user:id,name', 'category:id,name'])
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->map(fn (Post $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'status' => $p->status->value,
                'category' => $p->category?->name ?? 'Tanpa Kategori',
                'author' => $p->user?->name ?? 'Admin',
                'updated_at' => $p->updated_at?->diffForHumans(),
            ]);

        return inertia('dashboard', [
            'posts' => Post::count(),
            'banner' => Banner::count(),
            'channel' => Channel::whereNotIn('status', [ChannelStatus::Unactive])->count(),
            'qna' => $qna
                ? Post::where('category_id', $qna->id)->where('status', 'pending')->count()
                : Post::where('status', 'pending')->count(),
            'visitsToday' => $visitsToday,
            'visitsWeek' => $visitsWeek,
            'visitsTotal' => $visitsTotal,
            'topPages' => $topPages,
            'dailyVisits' => $dailyVisits,
            'period' => $period,
            'channelStatuses' => $channelStatuses,
            'serverHealth' => $serverHealth,
            'recentPosts' => $recentPosts,
        ]);
    }
}
