<?php

namespace App\Jobs;

use App\Models\Channel;
use App\Models\Recording;
use App\Events\RadioUpdate;
use App\Http\Resources\ChannelResource;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

class ProcessChannelStatsJob implements ShouldQueue, ShouldBeUnique
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $channel;

    /**
     * The number of seconds after which the job's unique lock will be released.
     *
     * @var int
     */
    public $uniqueFor = 60;

    /**
     * Create a new job instance.
     */
    public function __construct(Channel $channel)
    {
        $this->channel = $channel;
    }

    /**
     * The unique ID of the job.
     */
    public function uniqueId(): string
    {
        return $this->channel->id;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $channel = $this->channel;
        $slug = Str::slug($channel->name);
        $key = "shoutcast:channel:{$slug}:last_data";

        $cached = Redis::get($key);
        $old = $cached ? json_decode($cached, true) : [];

        $isOffline = false;
        $new = null;
        try {
            $resp = Http::timeout(10)->get($channel->url . '/stats?sid=1&json=1');
            if (!$resp->successful() || !($new = $resp->json())) {
                $isOffline = true;
                Log::warning("Failed to fetch/decode stats for channel: {$channel->name} (HTTP {$resp->status()})");
            }
        } catch (\Throwable $e) {
            $isOffline = true;
            Log::warning("Network/DNS error fetching stats for channel {$channel->name}: {$e->getMessage()}");
        }

        $gracePeriodKey = "shoutcast:channel:{$slug}:grace_period";

        if ($isOffline) {
            $titleNow = false;
            $new = [
                'uniquelisteners' => 0,
                'servertitle' => $channel->name,
                'songtitle' => 'Radio Offline (Buffering...)',
            ];
        } else {
            $newTitle = $new['songtitle'] ?? null;
            $titleNow = Str::contains(Str::upper($newTitle ?? ''), ['LIVE', 'ONAIR']);
        }

        $newStatus = 'record';
        if ($titleNow) {
            $newStatus = 'live';
            Redis::del($gracePeriodKey);
        } else {
            if ($channel->status?->value === 'live') {
                $graceStart = Redis::get($gracePeriodKey);
                if (!$graceStart) {
                    Redis::set($gracePeriodKey, time());
                    $newStatus = 'live';
                    Log::warning("Channel {$channel->name} lost LIVE signal. Starting 5-min grace period.");
                } else {
                    if (time() - $graceStart > 300) {
                        $newStatus = 'record';
                        Redis::del($gracePeriodKey);
                        Log::info("Grace period ended for {$channel->name}. Changing status to record.");
                    } else {
                        $newStatus = 'live';
                    }
                }
            } else {
                $newStatus = 'record';
                Redis::del($gracePeriodKey);
            }
        }

        // Cek perubahan title, listeners, atau status
        $oldTitle = $old['songtitle'] ?? null;
        $oldListeners = $old['currentlisteners'] ?? null;
        $newTitle = $new['songtitle'] ?? null;
        $newListeners = $new['uniquelisteners'] ?? null;
        $titleChanged = ($oldTitle !== $newTitle);
        $listenersChanged = ($oldListeners !== $newListeners);
        $statusChanged = ($channel->status?->value !== $newStatus);

        // Update hanya jika status berubah
        if ($channel->status?->value !== $newStatus) {
            if ($newStatus == 'live') {
                if ((bool) ($channel->auto_record ?? true)) {
                    $this->startRecording($channel, $newTitle);
                } else {
                    Log::info("Auto-record nonaktif untuk channel {$channel->name}, melewati perekaman otomatis.");
                }

                Log::info('Webhook URL:', ['url' => config('services.n8n.webhook_url')]);
                if (config('services.n8n.webhook_url')) {
                    try {
                        Http::timeout(10)->post(config('services.n8n.webhook_url'), [
                            'channel' => $channel->name,
                            'description' => str_ireplace(['live', 'onair'], '', $newTitle),
                        ]);
                    } catch (\Throwable $e) {
                        Log::warning("Gagal mengirim webhook n8n untuk {$channel->name}: {$e->getMessage()}");
                    }
                } else {
                    Log::warning('N8N webhook URL is not set.');
                }
            } else {
                $this->stopRecording($channel);
            }
            $channel->update(['status' => $newStatus]);
            Log::info("Update status channel {$channel->name} dari {$channel->status?->value} ke {$newStatus}");
        } else {
            // Jika tetap LIVE, pantau judul dominan & proses FFMPEG
            if ($newStatus === 'live') {
                $activeRecording = Recording::where('channel_id', $channel->id)->where('status', 'recording')->latest()->first();
                if ($activeRecording) {
                    if (! $isOffline) {
                        $this->recordTitleSample($activeRecording, $newTitle, $channel);
                        $this->applyBestRecordingTitle($activeRecording, false);
                    }

                    if ($activeRecording->ffmpeg_pid && ! $this->isProcessRunning($activeRecording->ffmpeg_pid)) {
                        Log::warning("FFMPEG process {$activeRecording->ffmpeg_pid} died unexpectedly for {$channel->name}.");

                        $this->finalizeRecording($activeRecording, $channel);

                        if ((bool) ($channel->auto_record ?? true)) {
                            $this->startRecording($channel, $newTitle);
                        }
                    }
                } elseif ((bool) ($channel->auto_record ?? true)) {
                    // Auto-record baru diaktifkan saat siaran sudah LIVE
                    $this->startRecording($channel, $newTitle);
                }
            }
        }

        $dataSource = [
            ...$channel->toArray(),
            'currentlisteners' => $new['uniquelisteners'] ?? 0,
            'servertitle' => $new['servertitle'] ?? null,
            'songtitle' => $new['songtitle'] ?? null,
            'status' => $newStatus,
        ];

        // set new data to Redis
        Redis::set($key, json_encode($dataSource));

        // Broadcast & log changes
        if ($titleChanged || $listenersChanged || $statusChanged) {
            try {
                event(new RadioUpdate(ChannelResource::make($dataSource)->resolve()));
            } catch (\Throwable $e) {
                Log::error("Gagal broadcast RadioUpdate untuk {$channel->name}: " . $e->getMessage());
            }
            Log::info("Perubahan data pada channel: {$channel->name} - Status: {$newStatus}, Title: {$newTitle}, Listeners: {$newListeners}");
        } else {
            Log::info("Tidak ada perubahan data pada channel: {$channel->name}");
        }
    }

    protected function startRecording(Channel $channel, $title)
    {
        $fileName = Str::slug($channel->name . '-' . now()->format('Y-m-d-H-i-s')) . '.mp3';
        $filePath = 'recordings/' . $fileName;
        $absolutePath = storage_path('app/public/' . $filePath);

        if (!file_exists(storage_path('app/public/recordings'))) {
            mkdir(storage_path('app/public/recordings'), 0755, true);
        }

        $parsedUrl = parse_url($channel->url);
        $streamUrl = rtrim($channel->url, '/');
        // Hanya tambahkan /; jika URL tidak memiliki path (untuk Shoutcast v1)
        if (!isset($parsedUrl['path']) || $parsedUrl['path'] == '') {
            $streamUrl .= '/;';
        }

        $logFile = storage_path('logs/ffmpeg-' . $channel->id . '.log');
        $cmd = "nohup ffmpeg -reconnect 1 -reconnect_streamed 1 -reconnect_delay_max 10 -user_agent \"Mozilla/5.0 (Windows NT 10.0; Win64; x64)\" -i " . escapeshellarg($streamUrl) . " -c:a libmp3lame -b:a 64k " . escapeshellarg($absolutePath) . " > " . escapeshellarg($logFile) . " 2>&1 & echo $!";
        $pid = trim(shell_exec($cmd));

        $timeString = now()->timezone('Asia/Makassar')->format('d M Y H:i \W\I\T\A');
        $finalTitle = $title ? ($title . ' - ' . $timeString) : ('Rekaman ' . $channel->name . ' ' . $timeString);

        $recording = Recording::create([
            'channel_id' => $channel->id,
            'title' => $finalTitle,
            'file_path' => $filePath,
            'status' => 'recording',
            'ffmpeg_pid' => $pid,
        ]);

        try {
            Redis::setex("shoutcast:recording:{$recording->id}:started_at_label", 43200, $timeString);
            $this->recordTitleSample($recording, $title, $channel);
        } catch (\Throwable $e) {
            Log::warning("Gagal menyimpan tracking judul awal rekaman #{$recording->id}: {$e->getMessage()}");
        }

        Log::info("Started recording channel {$channel->name} with PID {$pid}");
    }

    protected function isProcessRunning($pid)
    {
        if (!$pid) return false;

        if (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') {
            exec("tasklist /FI \"PID eq $pid\" 2>NUL", $output);
            return count($output) > 1 && strpos(implode(" ", $output), (string)$pid) !== false;
        } else {
            if (function_exists('posix_kill')) {
                $isRunning = posix_kill((int)$pid, 0);
                if (posix_get_last_error() === 1) { // EPERM (process exists but belongs to another user)
                    return true;
                }
                return $isRunning;
            }
            exec("kill -0 " . escapeshellarg($pid) . " 2>/dev/null", $output, $returnCode);
            return $returnCode === 0;
        }
    }

    protected function stopRecording(Channel $channel)
    {
        $recordings = \App\Models\Recording::where('channel_id', $channel->id)
            ->where('status', 'recording')
            ->get();

        foreach ($recordings as $rec) {
            if ($rec->ffmpeg_pid) {
                if (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') {
                    exec("taskkill /F /PID " . escapeshellarg($rec->ffmpeg_pid) . " >NUL 2>&1");
                } else {
                    exec("kill -15 " . escapeshellarg($rec->ffmpeg_pid) . " >/dev/null 2>&1");
                }
                // Give ffmpeg a moment to flush the MP3 trailer before measuring size/duration
                usleep(500000);
            }

            $this->finalizeRecording($rec, $channel);
        }
    }

    protected function finalizeRecording(Recording $rec, Channel $channel): void
    {
        $minDurationSeconds = 180; // Auto-delete recordings shorter than 3 minutes

        $this->applyBestRecordingTitle($rec, true);

        $absolutePath = storage_path('app/public/' . $rec->file_path);
        $size = file_exists($absolutePath) ? (int) filesize($absolutePath) : 0;
        $duration = $this->detectAudioDurationSeconds($absolutePath, $size);

        if ($duration < $minDurationSeconds && ! $rec->is_published) {
            $recId = $rec->id;
            $recTitle = $rec->title;

            if ($rec->file_path && file_exists($absolutePath)) {
                @unlink($absolutePath);
            }
            $rec->delete();

            Log::warning("Rekaman #{$recId} ({$channel->name} | {$recTitle}) otomatis dihapus karena durasi < 3 menit ({$duration}s, {$size} bytes).");
            return;
        }

        $parsedMeta = \App\Support\RecordingMetadataParser::parse((string) $rec->title, $rec->created_at);
        $updatePayload = [
            'status' => 'completed',
            'file_size' => $size,
            'duration' => $duration > 0 ? $duration : null,
        ];
        if (empty($rec->speaker) && $parsedMeta['speaker']) {
            $updatePayload['speaker'] = $parsedMeta['speaker'];
        }
        if (empty($rec->kitab) && $parsedMeta['kitab']) {
            $updatePayload['kitab'] = $parsedMeta['kitab'];
        }
        if (empty($rec->location) && $parsedMeta['location']) {
            $updatePayload['location'] = $parsedMeta['location'];
        }
        if (empty($rec->type) || $rec->type === 'rutin') {
            $updatePayload['type'] = $parsedMeta['type'];
        }
        if (empty($rec->recorded_at) && $parsedMeta['recorded_at']) {
            $updatePayload['recorded_at'] = $parsedMeta['recorded_at'];
        }

        $rec->update($updatePayload);

        Log::info("Stopped recording for channel {$channel->name}. File size: {$size} bytes | Duration: {$duration}s | Final title: {$rec->title}");
    }

    /**
     * Detect audio duration via ffprobe, falling back to ~64kbps estimate (8000 B/s).
     */
    protected function detectAudioDurationSeconds(string $absolutePath, int $sizeBytes): int
    {
        if (file_exists($absolutePath) && $sizeBytes > 0) {
            $cmd = 'ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 '
                . escapeshellarg($absolutePath) . ' 2>/dev/null';
            $out = trim((string) @shell_exec($cmd));
            if ($out !== '' && is_numeric($out) && (float) $out > 0) {
                return (int) round((float) $out);
            }
            return (int) round($sizeBytes / 8000);
        }

        return 0;
    }

    /**
     * Filter out empty, offline/buffering placeholders, or bare channel/LIVE labels.
     */
    protected function isMeaningfulTitle(?string $title, Channel $channel): bool
    {
        if (! $title) {
            return false;
        }
        $clean = trim((string) preg_replace('/\s+/', ' ', $title));
        if (mb_strlen($clean) < 4) {
            return false;
        }

        $lower = Str::lower($clean);
        if (Str::contains($lower, ['radio offline', 'buffering', 'unknown', 'untitled'])) {
            return false;
        }

        if (strcasecmp($clean, trim((string) $channel->name)) === 0) {
            return false;
        }

        // Ignore bare "LIVE" / "ONAIR" tags with no actual topic
        $stripped = trim((string) preg_replace('/\b(live|onair|on air)\b|[\s|\-:•—]+/iu', ' ', $clean));
        if (mb_strlen($stripped) < 3) {
            return false;
        }

        return true;
    }

    /**
     * Count how many minutes each meaningful title stays active during a recording session.
     */
    protected function recordTitleSample(Recording $recording, ?string $rawTitle, Channel $channel): void
    {
        if (! $this->isMeaningfulTitle($rawTitle, $channel)) {
            return;
        }

        $clean = trim((string) preg_replace('/\s+/', ' ', (string) $rawTitle));
        $statsKey = "shoutcast:recording:{$recording->id}:title_stats";

        try {
            $raw = Redis::get($statsKey);
            $stats = $raw ? json_decode($raw, true) : [];
            if (! is_array($stats)) {
                $stats = [];
            }

            if (! isset($stats[$clean])) {
                $stats[$clean] = ['count' => 0, 'last_seen' => 0];
            }
            $stats[$clean]['count'] = ((int) ($stats[$clean]['count'] ?? 0)) + 1;
            $stats[$clean]['last_seen'] = time();

            Redis::setex($statsKey, 43200, json_encode($stats));
        } catch (\Throwable $e) {
            Log::warning("Gagal merekam sampel judul rekaman #{$recording->id}: {$e->getMessage()}");
        }
    }

    /**
     * Pick the most dominant (highest active duration count) title;
     * on tie, prefer the most recently seen title.
     */
    protected function pickBestTitle(Recording $recording): ?string
    {
        $statsKey = "shoutcast:recording:{$recording->id}:title_stats";

        try {
            $raw = Redis::get($statsKey);
            $stats = $raw ? json_decode($raw, true) : [];
            if (! is_array($stats) || empty($stats)) {
                return null;
            }

            $bestTitle = null;
            $bestCount = -1;
            $bestLastSeen = -1;

            foreach ($stats as $title => $meta) {
                $count = (int) ($meta['count'] ?? 0);
                $lastSeen = (int) ($meta['last_seen'] ?? 0);
                if ($count > $bestCount || ($count === $bestCount && $lastSeen >= $bestLastSeen)) {
                    $bestTitle = (string) $title;
                    $bestCount = $count;
                    $bestLastSeen = $lastSeen;
                }
            }

            return $bestTitle;
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Apply the dominant/latest title to the recording using its original start timestamp.
     */
    protected function applyBestRecordingTitle(Recording $recording, bool $cleanup = false): void
    {
        $statsKey = "shoutcast:recording:{$recording->id}:title_stats";
        $labelKey = "shoutcast:recording:{$recording->id}:started_at_label";

        $best = $this->pickBestTitle($recording);
        if ($best !== null) {
            $timeString = null;
            try {
                $timeString = Redis::get($labelKey);
            } catch (\Throwable $e) {
                $timeString = null;
            }

            if (! $timeString) {
                $timeString = ($recording->created_at ?? now())
                    ->timezone('Asia/Makassar')
                    ->format('d M Y H:i \W\I\T\A');
            }

            $suffix = " - {$timeString}";
            $maxTitleLen = max(10, 250 - mb_strlen($suffix));
            $finalTitle = Str::limit($best, $maxTitleLen, '') . $suffix;

            if ($recording->title !== $finalTitle) {
                $recording->update(['title' => $finalTitle]);
                Log::info("Updated recording #{$recording->id} title to dominant: {$finalTitle}");
            }
        }

        if ($cleanup) {
            try {
                Redis::del($statsKey, $labelKey);
            } catch (\Throwable $e) {
                // ignore cleanup errors
            }
        }
    }
}
