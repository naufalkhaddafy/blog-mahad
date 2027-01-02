<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\PageVisit;
use App\Models\Post;
use App\Models\Recording;
use App\Support\PublicCache;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

class MonitoringController extends Controller
{
    public function visitors(Request $request)
    {
        $today = Carbon::today()->toDateString();
        $startDate = $request->input('start_date', Carbon::now()->subDays(14)->toDateString());
        $endDate = $request->input('end_date', $today);
        
        $totalPageVisits = PageVisit::count();
        $todayPageVisits = PageVisit::where('visited_date', $today)->count();
        
        // Unique visitors today (by session_id)
        $todayUniqueVisitors = PageVisit::where('visited_date', $today)
                                        ->distinct('session_id')
                                        ->count('session_id');

        $totalUniqueVisitors = PageVisit::distinct('session_id')->count('session_id');

        // Stats for chart / Daily Visits
        $dailyVisitsQuery = PageVisit::selectRaw("
            visited_date, 
            count(*) as total_views,
            count(DISTINCT session_id) as unique_visitors,
            SUM(CASE WHEN user_agent LIKE '%Mobile%' OR user_agent LIKE '%Android%' OR user_agent LIKE '%iPhone%' OR user_agent LIKE '%iPad%' THEN 1 ELSE 0 END) as mobile_views,
            SUM(CASE WHEN user_agent NOT LIKE '%Mobile%' AND user_agent NOT LIKE '%Android%' AND user_agent NOT LIKE '%iPhone%' AND user_agent NOT LIKE '%iPad%' THEN 1 ELSE 0 END) as desktop_views
        ");
        
        if ($startDate) {
            $dailyVisitsQuery->where('visited_date', '>=', $startDate);
        }
        if ($endDate) {
            $dailyVisitsQuery->where('visited_date', '<=', $endDate);
        }
            
        $dailyVisits = $dailyVisitsQuery->groupBy('visited_date')
            ->orderBy('visited_date', 'asc')
            ->get()
            ->map(fn ($row) => [
                'visited_date' => (string) $row->visited_date,
                'total_views' => (int) $row->total_views,
                'unique_visitors' => (int) $row->unique_visitors,
                'mobile_views' => (int) $row->mobile_views,
                'desktop_views' => (int) $row->desktop_views,
            ]);

        // Browser Stats
        $browserStatsQuery = PageVisit::selectRaw("
            CASE 
                WHEN user_agent LIKE '%Chrome%' AND user_agent NOT LIKE '%Edg%' AND user_agent NOT LIKE '%OPR%' THEN 'Chrome'
                WHEN user_agent LIKE '%Safari%' AND user_agent NOT LIKE '%Chrome%' THEN 'Safari'
                WHEN user_agent LIKE '%Firefox%' THEN 'Firefox'
                WHEN user_agent LIKE '%Edg%' THEN 'Edge'
                WHEN user_agent LIKE '%OPR%' OR user_agent LIKE '%Opera%' THEN 'Opera'
                ELSE 'Other'
            END as browser,
            count(*) as total
        ");
        
        if ($startDate) {
            $browserStatsQuery->where('visited_date', '>=', $startDate);
        }
        if ($endDate) {
            $browserStatsQuery->where('visited_date', '<=', $endDate);
        }

        $browserStats = $browserStatsQuery->groupBy('browser')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'browser' => (string) $row->browser,
                'total' => (int) $row->total,
            ]);

        // Top 10 halaman paling banyak dikunjungi
        $topPagesQuery = PageVisit::selectRaw('url, count(*) as total_views');
        
        if ($startDate) {
            $topPagesQuery->where('visited_date', '>=', $startDate);
        }
        if ($endDate) {
            $topPagesQuery->where('visited_date', '<=', $endDate);
        }

        $topPages = $topPagesQuery->groupBy('url')
            ->orderByDesc('total_views')
            ->limit(10)
            ->get()
            ->map(function ($item) {
                $parsed = parse_url($item->url);
                return [
                    'url' => (string) $item->url,
                    'path' => $parsed['path'] ?? '/',
                    'total_views' => (int) $item->total_views,
                ];
            });
        $visitorStatsQuery = PageVisit::selectRaw('visited_date, count(DISTINCT session_id) as visitors, count(*) as page_views');
        
        if ($startDate) {
            $visitorStatsQuery->where('visited_date', '>=', $startDate);
        }
        if ($endDate) {
            $visitorStatsQuery->where('visited_date', '<=', $endDate);
        }
            
        $visitorStats = $visitorStatsQuery->groupBy('visited_date')
            ->orderBy('visited_date', 'asc')
            ->get();

        $recentVisitsQuery = PageVisit::with('user:id,name');
        
        if ($startDate) {
            $recentVisitsQuery->where('visited_date', '>=', $startDate);
        }
        if ($endDate) {
            $recentVisitsQuery->where('visited_date', '<=', $endDate);
        }

        $recentVisits = $recentVisitsQuery->orderBy('created_at', 'desc')->paginate(20)->withQueryString();

        // Content & Audio Analytics
        $hasPlayCount = Schema::hasColumn('recordings', 'play_count');
        $topRecordings = Recording::query()
            ->with('channel:id,name')
            ->where('is_published', true)
            ->orderByDesc($hasPlayCount ? 'play_count' : 'created_at')
            ->limit(8)
            ->get()
            ->map(fn (Recording $r) => [
                'id' => $r->id,
                'title' => $r->title,
                'channel_name' => $r->channel?->name,
                'play_count' => (int) ($hasPlayCount ? ($r->play_count ?? 0) : 0),
                'created_at' => $r->created_at?->toIso8601String(),
            ]);

        $totalAudioPlays = $hasPlayCount
            ? (int) Recording::where('is_published', true)->sum('play_count')
            : 0;

        $categoryStats = Category::query()
            ->withCount(['posts' => fn ($q) => $q->where('status', 'publish')])
            ->orderByDesc('posts_count')
            ->limit(8)
            ->get()
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'posts_count' => (int) $c->posts_count,
            ]);

        return Inertia::render('monitoring/visitors', [
            'stats' => [
                'totalPageVisits' => $totalPageVisits,
                'todayPageVisits' => $todayPageVisits,
                'totalUniqueVisitors' => $totalUniqueVisitors,
                'todayUniqueVisitors' => $todayUniqueVisitors,
                'totalAudioPlays' => $totalAudioPlays,
            ],
            'dailyVisits' => $dailyVisits,
            'topPages' => $topPages,
            'browserStats' => $browserStats,
            'topRecordings' => $topRecordings,
            'categoryStats' => $categoryStats,
            'recentVisits' => $recentVisits,
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]
        ]);
    }

    public function logs(Request $request)
    {
        $logFiles = $this->listLaravelLogFiles();
        $requestedFile = basename((string) $request->input('file', ''));
        $allowedNames = array_column($logFiles, 'name');

        $activeFile = in_array($requestedFile, $allowedNames, true)
            ? $requestedFile
            : ($allowedNames[0] ?? 'laravel.log');

        $activeLevel = strtolower((string) $request->input('level', 'all'));
        if (!in_array($activeLevel, ['all', 'error', 'warning', 'info', 'debug'], true)) {
            $activeLevel = 'all';
        }
        $activeSearch = trim((string) $request->input('search', ''));

        $logPath = storage_path('logs/' . $activeFile);
        $logs = [];
        $levelCounts = ['error' => 0, 'warning' => 0, 'info' => 0, 'debug' => 0];

        if (File::exists($logPath)) {
            $rawLines = array_reverse($this->tailFileLines($logPath, 500));
            foreach ($rawLines as $line) {
                if (preg_match('/\.(ERROR|CRITICAL|ALERT|EMERGENCY):/i', $line)) {
                    $levelCounts['error']++;
                } elseif (preg_match('/\.WARNING:/i', $line)) {
                    $levelCounts['warning']++;
                } elseif (preg_match('/\.INFO:/i', $line)) {
                    $levelCounts['info']++;
                } elseif (preg_match('/\.DEBUG:/i', $line)) {
                    $levelCounts['debug']++;
                }
            }
            $logs = $rawLines;
        }

        // Read ffmpeg logs safely without loading entire files into memory
        $recordLogs = [];
        $ffmpegFiles = glob(storage_path('logs/ffmpeg-*.log'));
        if ($ffmpegFiles) {
            foreach ($ffmpegFiles as $f) {
                $recordLogs[] = '=== ' . basename($f) . ' ===';
                $slice = $this->tailFileLines($f, 50);
                $recordLogs = array_merge($recordLogs, $slice);
                $recordLogs[] = '';
            }
        }

        return Inertia::render('monitoring/logs', [
            'logs' => $logs,
            'recordLogs' => $recordLogs,
            'logFiles' => $logFiles,
            'activeFile' => $activeFile,
            'activeLevel' => $activeLevel,
            'activeSearch' => $activeSearch,
            'levelCounts' => $levelCounts,
        ]);
    }

    public function downloadLog(Request $request)
    {
        $logFiles = $this->listLaravelLogFiles();
        $allowedNames = array_column($logFiles, 'name');
        $requested = basename((string) $request->input('file', ''));

        if (!in_array($requested, $allowedNames, true)) {
            abort(404, 'Log file not found.');
        }

        $path = storage_path('logs/' . $requested);
        if (!File::exists($path)) {
            abort(404, 'Log file not found.');
        }

        ActivityLog::record('logs.download', 'Mengunduh file log: ' . $requested, 'Log', null);

        return response()->download($path, $requested);
    }

    public function health()
    {
        $checks = [];

        // 1. Database
        $t0 = microtime(true);
        try {
            DB::select('SELECT 1');
            $checks[] = [
                'key' => 'database',
                'label' => 'Database (MariaDB)',
                'ok' => true,
                'latency_ms' => round((microtime(true) - $t0) * 1000, 1),
                'detail' => 'Koneksi aktif ke ' . (string) config('database.default'),
            ];
        } catch (\Throwable $e) {
            $checks[] = [
                'key' => 'database',
                'label' => 'Database (MariaDB)',
                'ok' => false,
                'latency_ms' => null,
                'detail' => $e->getMessage(),
            ];
        }

        // 2. Redis
        $t0 = microtime(true);
        try {
            Redis::ping();
            $checks[] = [
                'key' => 'redis',
                'label' => 'Redis Cache & Queue',
                'ok' => true,
                'latency_ms' => round((microtime(true) - $t0) * 1000, 1),
                'detail' => 'Host: ' . config('database.redis.default.host') . ':' . config('database.redis.default.port'),
            ];
        } catch (\Throwable $e) {
            $checks[] = [
                'key' => 'redis',
                'label' => 'Redis Cache & Queue',
                'ok' => false,
                'latency_ms' => null,
                'detail' => $e->getMessage(),
            ];
        }

        // 3. Reverb WebSocket TCP probe
        $reverbHost = (string) config('broadcasting.connections.reverb.options.host', 'reverb');
        $reverbPort = (int) config('broadcasting.connections.reverb.options.port', 8080);
        $t0 = microtime(true);
        $errno = 0;
        $errstr = '';
        $sock = @fsockopen($reverbHost, $reverbPort, $errno, $errstr, 2);
        if ($sock) {
            fclose($sock);
            $checks[] = [
                'key' => 'reverb',
                'label' => 'Reverb WebSocket',
                'ok' => true,
                'latency_ms' => round((microtime(true) - $t0) * 1000, 1),
                'detail' => "Terhubung ke {$reverbHost}:{$reverbPort}",
            ];
        } else {
            $checks[] = [
                'key' => 'reverb',
                'label' => 'Reverb WebSocket',
                'ok' => false,
                'latency_ms' => null,
                'detail' => "Gagal ke {$reverbHost}:{$reverbPort} ({$errstr})",
            ];
        }

        // 4. Inertia SSR TCP probe
        $ssrUrl = (string) config('inertia.ssr.url', 'http://127.0.0.1:13714');
        $parsedSsr = parse_url($ssrUrl);
        $ssrHost = $parsedSsr['host'] ?? '127.0.0.1';
        $ssrPort = (int) ($parsedSsr['port'] ?? 13714);
        $t0 = microtime(true);
        $ssrSock = @fsockopen($ssrHost, $ssrPort, $errno, $errstr, 2);
        if ($ssrSock) {
            fclose($ssrSock);
            $checks[] = [
                'key' => 'ssr',
                'label' => 'Inertia SSR Server',
                'ok' => true,
                'latency_ms' => round((microtime(true) - $t0) * 1000, 1),
                'detail' => "Aktif di {$ssrHost}:{$ssrPort}",
            ];
        } else {
            $checks[] = [
                'key' => 'ssr',
                'label' => 'Inertia SSR Server',
                'ok' => false,
                'latency_ms' => null,
                'detail' => "Tidak merespons di {$ssrHost}:{$ssrPort}",
            ];
        }

        // 5. Queue Worker (Horizon) status
        try {
            $horizonOk = false;
            $horizonDetail = 'Tidak ada supervisor Horizon aktif';

            if (class_exists(\Laravel\Horizon\Contracts\MasterSupervisorRepository::class)) {
                $masters = collect(app(\Laravel\Horizon\Contracts\MasterSupervisorRepository::class)->all());
                if ($masters->isNotEmpty()) {
                    $paused = $masters->contains(fn ($m) => ($m->status ?? null) === 'paused');
                    $supervisorCount = $masters->sum(fn ($m) => count($m->supervisors ?? []));
                    if ($paused) {
                        $horizonOk = false;
                        $horizonDetail = 'Horizon sedang paused';
                    } else {
                        $horizonOk = true;
                        $horizonDetail = "Horizon aktif ({$masters->count()} master, {$supervisorCount} supervisor)";
                    }
                }
            } else {
                $horizonOk = true;
                $horizonDetail = 'Horizon tidak terpasang';
            }

            $checks[] = [
                'key' => 'queue',
                'label' => 'Queue Worker (Horizon)',
                'ok' => $horizonOk,
                'latency_ms' => null,
                'detail' => $horizonDetail,
            ];
        } catch (\Throwable $e) {
            $checks[] = [
                'key' => 'queue',
                'label' => 'Queue Worker (Horizon)',
                'ok' => false,
                'latency_ms' => null,
                'detail' => $e->getMessage(),
            ];
        }

        // 6. Failed Jobs snapshot
        try {
            $failedJobs = Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0;
            $checks[] = [
                'key' => 'failed_jobs',
                'label' => 'Failed Jobs',
                'ok' => $failedJobs === 0,
                'latency_ms' => null,
                'detail' => $failedJobs === 0
                    ? 'Tidak ada failed job'
                    : "{$failedJobs} failed job tercatat (cek Horizon)",
            ];
        } catch (\Throwable $e) {
            $checks[] = [
                'key' => 'failed_jobs',
                'label' => 'Failed Jobs',
                'ok' => false,
                'latency_ms' => null,
                'detail' => $e->getMessage(),
            ];
        }

        $storagePath = storage_path('app/public');
        $disk = [
            'total_bytes' => (int) (@disk_total_space($storagePath) ?: 0),
            'free_bytes' => (int) (@disk_free_space($storagePath) ?: 0),
            'recordings_bytes' => $this->dirSizeBytes(storage_path('app/public/recordings')),
            'logs_bytes' => $this->dirSizeBytes(storage_path('logs')),
            'backups_bytes' => $this->dirSizeBytes(storage_path('app/private/backups')),
        ];

        $stack = config('logging.channels.stack.channels', ['daily']);

        return Inertia::render('monitoring/health', [
            'checks' => $checks,
            'disk' => $disk,
            'audioAudit' => $this->auditAudioStorage(),
            'phpVersion' => PHP_VERSION,
            'laravelVersion' => app()->version(),
            'appVersion' => config('app.version', 'dev'),
            'logStack' => is_array($stack) ? implode(',', $stack) : (string) $stack,
            'cacheStore' => (string) config('cache.default'),
            'queueConnection' => (string) config('queue.default'),
            'webhookConfigured' => !empty(config('services.n8n.webhook_url')),
        ]);
    }

    public function clearCache()
    {
        PublicCache::flush();
        try {
            Artisan::call('view:clear');
        } catch (\Throwable $e) {
            // Ignore view clear issues
        }

        ActivityLog::record('system.clear_cache', 'Membersihkan public cache & compiled views', 'System');

        flashMessage('Success', 'Cache publik berhasil dibersihkan');

        return back();
    }

    public function cleanupAudio(Request $request)
    {
        $validated = $request->validate([
            'mode' => 'required|in:orphans,missing',
        ]);

        $audit = $this->auditAudioStorage();

        if ($validated['mode'] === 'orphans') {
            $deleted = 0;
            $freed = 0;
            $baseDir = realpath(storage_path('app/public/recordings'));
            foreach ($audit['orphan_paths'] as $relPath) {
                $full = storage_path('app/public/' . $relPath);
                $real = realpath($full);
                if ($baseDir && $real && str_starts_with($real, $baseDir . DIRECTORY_SEPARATOR) && is_file($real)) {
                    $size = (int) (@filesize($real) ?: 0);
                    if (@unlink($real)) {
                        $deleted++;
                        $freed += $size;
                    }
                }
            }
            Cache::forget('dirsize:' . md5(storage_path('app/public/recordings')));
            ActivityLog::record('system.cleanup_audio_orphans', "Menghapus {$deleted} file audio yatim (" . round($freed / 1048576, 2) . ' MB)', 'System');
            flashMessage('Success', "Berhasil menghapus {$deleted} file audio yatim.");
        } else {
            $ids = array_column($audit['missing_rows'], 'id');
            $deleted = empty($ids) ? 0 : DB::table('recordings')->whereIn('id', $ids)->delete();
            if ($deleted > 0) {
                PublicCache::flush();
            }
            ActivityLog::record('system.cleanup_audio_missing', "Menghapus {$deleted} baris rekaman tanpa file fisik", 'System');
            flashMessage('Success', "Berhasil menghapus {$deleted} baris rekaman tanpa file.");
        }

        return back();
    }

    /**
     * Compare files inside storage/app/public/recordings with recordings table rows.
     *
     * @return array{orphan_count: int, orphan_bytes: int, orphan_paths: array<int, string>, missing_count: int, missing_rows: array<int, array{id: int, title: string, file_path: string}>}
     */
    private function auditAudioStorage(): array
    {
        $recDir = storage_path('app/public/recordings');
        $diskFiles = [];

        if (is_dir($recDir)) {
            $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($recDir, \FilesystemIterator::SKIP_DOTS));
            foreach ($it as $file) {
                if (! $file->isFile()) {
                    continue;
                }
                $rel = 'recordings/' . ltrim(str_replace('\\', '/', substr($file->getPathname(), strlen($recDir))), '/');
                $diskFiles[$rel] = (int) $file->getSize();
            }
        }

        $dbRows = Schema::hasTable('recordings')
            ? DB::table('recordings')->select('id', 'title', 'file_path', 'status')->get()
            : collect();

        $activePaths = [];
        $missingRows = [];

        foreach ($dbRows as $row) {
            $fp = ltrim(str_replace('\\', '/', (string) ($row->file_path ?? '')), '/');
            if ($fp === '') {
                continue;
            }
            $activePaths[$fp] = true;
            if (($row->status ?? '') !== 'recording' && ! isset($diskFiles[$fp])) {
                $full = storage_path('app/public/' . $fp);
                if (! file_exists($full)) {
                    $missingRows[] = [
                        'id' => (int) $row->id,
                        'title' => (string) ($row->title ?: 'Tanpa Judul'),
                        'file_path' => $fp,
                    ];
                }
            }
        }

        $orphanPaths = [];
        $orphanBytes = 0;
        foreach ($diskFiles as $rel => $bytes) {
            if (! isset($activePaths[$rel])) {
                $orphanPaths[] = $rel;
                $orphanBytes += $bytes;
            }
        }

        sort($orphanPaths);

        return [
            'orphan_count' => count($orphanPaths),
            'orphan_bytes' => $orphanBytes,
            'orphan_paths' => array_slice($orphanPaths, 0, 50),
            'missing_count' => count($missingRows),
            'missing_rows' => array_slice($missingRows, 0, 50),
        ];
    }

    public function testWebhook()
    {
        $url = config('services.n8n.webhook_url');
        if (!$url) {
            flashMessage('Error', 'N8N_WEBHOOK_URL belum dikonfigurasi');
            return back();
        }

        try {
            Http::timeout(8)->post($url, [
                'channel' => 'TES KONEKSI ADMIN',
                'description' => 'Tes webhook dari halaman Status Layanan (' . config('app.version', 'dev') . ')',
                'test' => true,
            ]);
            ActivityLog::record('system.test_webhook', 'Mengirim tes webhook n8n', 'System');
            flashMessage('Success', 'Tes webhook n8n berhasil dikirim');
        } catch (\Throwable $e) {
            flashMessage('Error', 'Gagal mengirim webhook: ' . $e->getMessage());
        }

        return back();
    }

    public function activities(Request $request)
    {
        if (!Schema::hasTable('activity_logs')) {
            return Inertia::render('monitoring/activities', [
                'activities' => ['data' => [], 'links' => [], 'total' => 0, 'from' => 0, 'to' => 0, 'last_page' => 1],
                'filters' => ['search' => '', 'action' => ''],
                'actions' => [],
            ]);
        }

        $query = ActivityLog::with('user:id,name')->orderByDesc('created_at');

        if ($request->filled('search')) {
            $s = '%' . trim((string) $request->search) . '%';
            $query->where('description', 'like', $s);
        }

        if ($request->filled('action')) {
            $query->where('action', (string) $request->action);
        }

        $activities = $query->paginate(25)->withQueryString();
        $actions = ActivityLog::query()->select('action')->distinct()->orderBy('action')->pluck('action');

        return Inertia::render('monitoring/activities', [
            'activities' => $activities,
            'filters' => [
                'search' => (string) $request->input('search', ''),
                'action' => (string) $request->input('action', ''),
            ],
            'actions' => $actions,
        ]);
    }

    /**
     * @return list<array{name: string, size: int, modified: string}>
     */
    private function listLaravelLogFiles(): array
    {
        $files = glob(storage_path('logs/laravel*.log')) ?: [];
        $list = [];
        foreach ($files as $path) {
            if (!is_file($path)) {
                continue;
            }
            $list[] = [
                'name' => basename($path),
                'size' => (int) (@filesize($path) ?: 0),
                'modified' => Carbon::createFromTimestamp(@filemtime($path) ?: time())->toIso8601String(),
            ];
        }
        usort($list, fn ($a, $b) => strcmp($b['modified'], $a['modified']));
        return $list;
    }

    private function dirSizeBytes(string $dir): int
    {
        if (!is_dir($dir)) {
            return 0;
        }
        return Cache::remember('dirsize:' . md5($dir), 120, function () use ($dir) {
            $bytes = 0;
            try {
                $it = new \RecursiveIteratorIterator(
                    new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS)
                );
                foreach ($it as $file) {
                    if ($file->isFile()) {
                        $bytes += $file->getSize();
                    }
                }
            } catch (\Throwable $e) {
                return 0;
            }
            return $bytes;
        });
    }

    public function changelog()
    {
        $changelogPath = base_path('CHANGELOG.md');
        $raw = File::exists($changelogPath) ? (string) File::get($changelogPath) : '';
        $updatedAt = File::exists($changelogPath)
            ? Carbon::createFromTimestamp(File::lastModified($changelogPath))->toIso8601String()
            : null;

        return Inertia::render('monitoring/changelog', [
            'releases' => $this->parseChangelog($raw),
            'rawMarkdown' => $raw,
            'appVersion' => config('app.version', 'dev'),
            'updatedAt' => $updatedAt,
        ]);
    }

    /**
     * Parse a Keep a Changelog markdown document into structured releases.
     *
     * @return list<array<string, mixed>>
     */
    private function parseChangelog(string $markdown): array
    {
        if (trim($markdown) === '') {
            return [];
        }

        $lines = preg_split("/\r\n|\n|\r/", $markdown) ?: [];
        $compareLinks = [];

        foreach ($lines as $line) {
            if (preg_match('/^\[([^\]]+)\]:\s*(https?:\/\/\S+)\s*$/', trim($line), $m)) {
                $compareLinks[trim($m[1])] = trim($m[2]);
            }
        }

        $releases = [];
        $currentRelease = null;
        $currentSection = null;
        $lastItemIndex = null;

        $flushSection = function () use (&$currentRelease, &$currentSection, &$lastItemIndex) {
            if ($currentRelease !== null && $currentSection !== null) {
                $currentRelease['sections'][] = $currentSection;
            }
            $currentSection = null;
            $lastItemIndex = null;
        };

        $flushRelease = function () use (&$releases, &$currentRelease, $flushSection) {
            $flushSection();
            if ($currentRelease !== null) {
                $releases[] = $currentRelease;
            }
            $currentRelease = null;
        };

        foreach ($lines as $line) {
            $trimmed = trim($line);

            // Release heading: ## [v1.3.2] — 2027-01-01
            if (preg_match('/^##\s+\[([^\]]+)\](?:\s*[—–-]\s*(.+))?$/u', $trimmed, $m)) {
                $flushRelease();
                $version = trim($m[1]);
                $currentRelease = [
                    'version' => $version,
                    'date' => isset($m[2]) ? trim($m[2]) : null,
                    'meta' => null,
                    'compareUrl' => $compareLinks[$version] ?? null,
                    'sections' => [],
                ];
                continue;
            }

            if ($currentRelease === null) {
                continue;
            }

            // Skip horizontal rules & link reference definitions
            if ($trimmed === '---' || preg_match('/^\[[^\]]+\]:\s*https?:\/\//', $trimmed)) {
                continue;
            }

            // Section heading: ### Added / ### Fixed / ### Changed
            if (preg_match('/^###\s+(.+)$/', $trimmed, $m)) {
                $flushSection();
                $currentSection = [
                    'title' => trim($m[1]),
                    'items' => [],
                ];
                continue;
            }

            // Italic meta line directly under release heading
            if ($currentSection === null && preg_match('/^\*(.+)\*$/', $trimmed, $m)) {
                $currentRelease['meta'] = $currentRelease['meta']
                    ? $currentRelease['meta'] . ' · ' . trim($m[1])
                    : trim($m[1]);
                continue;
            }

            // Nested bullet (indented by 2+ spaces)
            if ($currentSection !== null && $lastItemIndex !== null && preg_match('/^\s{2,}[-*]\s+(.+)$/', $line, $m)) {
                $currentSection['items'][$lastItemIndex]['details'][] = trim($m[1]);
                continue;
            }

            // Top-level bullet
            if ($currentSection !== null && preg_match('/^[-*]\s+(.+)$/', $trimmed, $m)) {
                $currentSection['items'][] = [
                    'text' => trim($m[1]),
                    'details' => [],
                ];
                $lastItemIndex = count($currentSection['items']) - 1;
            }
        }

        $flushRelease();

        return $releases;
    }

    /**
     * Read the last N non-empty lines from a file using reverse chunked seeking
     * so huge log files never exhaust PHP memory.
     *
     * @return list<string>
     */
    private function tailFileLines(string $path, int $maxLines = 500, int $maxBytes = 1048576): array
    {
        $handle = @fopen($path, 'rb');
        if ($handle === false) {
            return [];
        }

        try {
            $size = @filesize($path);
            if ($size === false || $size === 0) {
                return [];
            }

            $readLength = min($size, $maxBytes);
            $offset = $size - $readLength;

            if (fseek($handle, $offset, SEEK_SET) !== 0) {
                return [];
            }

            $buffer = '';
            while (!feof($handle) && strlen($buffer) < $readLength) {
                $chunk = fread($handle, min(65536, $readLength - strlen($buffer)));
                if ($chunk === false || $chunk === '') {
                    break;
                }
                $buffer .= $chunk;
            }

            $rawLines = preg_split("/\r\n|\n|\r/", $buffer) ?: [];

            // Drop potentially truncated first line when starting mid-file
            if ($offset > 0 && count($rawLines) > 1) {
                array_shift($rawLines);
            }

            $lines = array_values(array_filter(
                $rawLines,
                fn (string $line) => $line !== ''
            ));

            return array_slice($lines, -$maxLines);
        } finally {
            fclose($handle);
        }
    }

    public function exportVisitors(Request $request)
    {
        $startDate = $request->input('start_date');
        $endDate = $request->input('end_date');

        $query = PageVisit::query()->orderBy('created_at', 'desc');
        if ($startDate) {
            $query->where('visited_date', '>=', $startDate);
        }
        if ($endDate) {
            $query->where('visited_date', '<=', $endDate);
        }

        $filename = 'visitors-' . ($startDate ?: 'all') . '-to-' . ($endDate ?: now()->format('Y-m-d')) . '.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Tanggal', 'Waktu', 'URL', 'IP Address', 'Referer', 'User Agent']);

            $query->chunk(500, function ($rows) use ($out) {
                foreach ($rows as $row) {
                    fputcsv($out, [
                        $row->visited_date,
                        $row->created_at?->format('Y-m-d H:i:s'),
                        $row->url,
                        $row->ip_address,
                        $row->referer,
                        $row->user_agent,
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
