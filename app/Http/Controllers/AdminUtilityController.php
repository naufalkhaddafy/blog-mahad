<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Channel;
use App\Models\KajianSchedule;
use App\Models\Post;
use App\Models\Recording;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class AdminUtilityController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json([
                'posts' => [],
                'recordings' => [],
                'channels' => [],
                'categories' => [],
                'schedules' => [],
            ]);
        }

        $like = '%' . $q . '%';

        $posts = Post::query()
            ->select('id', 'title', 'status', 'slug')
            ->where('title', 'like', $like)
            ->orderByDesc('updated_at')
            ->limit(6)
            ->get()
            ->map(fn (Post $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'subtitle' => strtoupper((string) ($p->status?->value ?? $p->status ?? 'draft')),
                'href' => "/posts/{$p->id}/edit",
            ]);

        $recordings = Recording::query()
            ->select('id', 'title', 'is_published')
            ->where('title', 'like', $like)
            ->orderByDesc('created_at')
            ->limit(6)
            ->get()
            ->map(fn (Recording $r) => [
                'id' => $r->id,
                'title' => $r->title,
                'subtitle' => $r->is_published ? 'Published' : 'Draft',
                'href' => "/recordings/{$r->id}/edit",
            ]);

        $channels = Channel::query()
            ->select('id', 'name', 'status')
            ->where('name', 'like', $like)
            ->limit(4)
            ->get()
            ->map(fn (Channel $c) => [
                'id' => $c->id,
                'title' => $c->name,
                'subtitle' => strtoupper((string) ($c->status?->value ?? 'record')),
                'href' => '/radio/live-stream',
            ]);

        $categories = Category::query()
            ->select('id', 'name')
            ->where('name', 'like', $like)
            ->limit(4)
            ->get()
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'title' => $c->name,
                'subtitle' => 'Kategori',
                'href' => '/category',
            ]);

        $schedules = Schema::hasTable('kajian_schedules')
            ? KajianSchedule::query()
                ->select('id', 'title', 'speaker', 'type')
                ->where(function ($query) use ($like) {
                    $query->where('title', 'like', $like)
                        ->orWhere('speaker', 'like', $like);
                })
                ->limit(4)
                ->get()
                ->map(fn (KajianSchedule $s) => [
                    'id' => $s->id,
                    'title' => $s->title,
                    'subtitle' => trim(($s->speaker ? $s->speaker . ' · ' : '') . strtoupper($s->type)),
                    'href' => '/schedules',
                ])
            : collect();

        return response()->json([
            'posts' => $posts,
            'recordings' => $recordings,
            'channels' => $channels,
            'categories' => $categories,
            'schedules' => $schedules,
        ]);
    }

    public function notifications(): JsonResponse
    {
        $alerts = Cache::remember('admin:notifications:v1', 30, function () {
            $items = [];

            // 1. Pending Q&A posts
            $pendingCount = Post::where('status', 'pending')->count();
            if ($pendingCount > 0) {
                $items[] = [
                    'id' => 'pending-qna',
                    'severity' => 'warning',
                    'title' => "{$pendingCount} Artikel / Q&A menunggu review",
                    'description' => 'Segera tinjau dan publikasikan atau revisi konten masuk.',
                    'href' => '/posts?status=pending',
                ];
            }

            // 2. Unpublished completed recordings
            $draftRecs = Recording::where('is_published', false)
                ->where('status', 'completed')
                ->count();
            if ($draftRecs > 0) {
                $items[] = [
                    'id' => 'draft-recordings',
                    'severity' => 'info',
                    'title' => "{$draftRecs} Rekaman selesai belum dipublikasikan",
                    'description' => 'Edit di Audio Studio lalu publikasikan ke halaman Audio.',
                    'href' => '/recordings?is_published=0',
                ];
            }

            // 3. Recent ERROR lines in latest laravel log (tail last 128 KB only)
            $logPath = storage_path('logs/laravel.log');
            $dailyLogs = glob(storage_path('logs/laravel-*.log'));
            if (!empty($dailyLogs)) {
                rsort($dailyLogs);
                $logPath = $dailyLogs[0];
            }
            if (is_file($logPath)) {
                $errorCount = $this->countRecentErrors($logPath);
                if ($errorCount > 0) {
                    $items[] = [
                        'id' => 'log-errors',
                        'severity' => 'danger',
                        'title' => "{$errorCount} error terdeteksi di log terbaru",
                        'description' => basename($logPath) . ' — buka System Logs untuk detail.',
                        'href' => '/log?level=error',
                    ];
                }
            }

            // 4. Low disk space warning (< 20% free)
            $storagePath = storage_path('app/public');
            $free = @disk_free_space($storagePath) ?: 0;
            $total = @disk_total_space($storagePath) ?: 0;
            if ($total > 0) {
                $freePct = round(($free / $total) * 100);
                if ($freePct < 20) {
                    $freeGb = round($free / 1073741824, 1);
                    $items[] = [
                        'id' => 'disk-low',
                        'severity' => 'danger',
                        'title' => "Ruang disk tersisa {$freePct}% ({$freeGb} GB)",
                        'description' => 'Pertimbangkan membersihkan rekaman/backup lama.',
                        'href' => '/system-health',
                    ];
                }
            }

            return $items;
        });

        return response()->json([
            'items' => $alerts,
            'count' => count($alerts),
        ]);
    }

    private function countRecentErrors(string $path, int $maxBytes = 131072): int
    {
        $fh = @fopen($path, 'rb');
        if (!$fh) {
            return 0;
        }

        try {
            $size = @filesize($path);
            if (!$size) {
                return 0;
            }
            $readLen = min($size, $maxBytes);
            fseek($fh, $size - $readLen, SEEK_SET);
            $buf = fread($fh, $readLen) ?: '';
            return preg_match_all('/\.(ERROR|CRITICAL|ALERT|EMERGENCY):/', $buf) ?: 0;
        } finally {
            fclose($fh);
        }
    }
}
