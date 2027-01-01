<?php

namespace App\Http\Controllers;

use App\Models\PageVisit;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\File;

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

        return Inertia::render('monitoring/visitors', [
            'stats' => [
                'totalPageVisits' => $totalPageVisits,
                'todayPageVisits' => $todayPageVisits,
                'totalUniqueVisitors' => $totalUniqueVisitors,
                'todayUniqueVisitors' => $todayUniqueVisitors,
            ],
            'dailyVisits' => $dailyVisits,
            'topPages' => $topPages,
            'browserStats' => $browserStats,
            'recentVisits' => $recentVisits,
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]
        ]);
    }

    public function logs(Request $request)
    {
        $logPath = storage_path('logs/laravel.log');
        $dailyLogs = glob(storage_path('logs/laravel-*.log'));
        if (!empty($dailyLogs)) {
            rsort($dailyLogs);
            $logPath = $dailyLogs[0];
        }

        $logs = [];
        if (File::exists($logPath)) {
            $logs = $this->tailFileLines($logPath, 500);
            $logs = array_reverse($logs);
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
        ]);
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
