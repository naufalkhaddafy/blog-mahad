<?php

namespace App\Jobs;

use App\Http\Controllers\BackupController;
use App\Models\ActivityLog;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class CreateBackupJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public const STATUS_CACHE_KEY = 'backup:job:status:v1';

    public int $timeout = 900;
    public int $tries = 1;

    public function __construct(
        public bool $includeRecordings = false,
        public ?int $requestedBy = null,
    ) {}

    public function handle(): void
    {
        $startedAt = now()->toIso8601String();

        $this->setStatus([
            'status' => 'running',
            'step' => 'Membuat dump database...',
            'include_recordings' => $this->includeRecordings,
            'started_at' => $startedAt,
            'finished_at' => null,
            'file_name' => null,
            'size_bytes' => 0,
            'error' => null,
            'requested_by' => $this->requestedBy,
        ]);

        $controller = new BackupController();
        $result = $controller->buildTarBackup(
            $this->includeRecordings,
            function (string $step) use ($startedAt) {
                $this->setStatus([
                    'status' => 'running',
                    'step' => $step,
                    'include_recordings' => $this->includeRecordings,
                    'started_at' => $startedAt,
                    'finished_at' => null,
                    'file_name' => null,
                    'size_bytes' => 0,
                    'error' => null,
                    'requested_by' => $this->requestedBy,
                ]);
            }
        );

        if ($result['ok']) {
            $sizeMb = round($result['size_bytes'] / 1048576, 2);
            $this->setStatus([
                'status' => 'completed',
                'step' => 'Selesai',
                'include_recordings' => $this->includeRecordings,
                'started_at' => $startedAt,
                'finished_at' => now()->toIso8601String(),
                'file_name' => $result['file_name'],
                'size_bytes' => $result['size_bytes'],
                'error' => null,
                'requested_by' => $this->requestedBy,
            ]);

            try {
                ActivityLog::create([
                    'user_id' => $this->requestedBy,
                    'action' => 'backup.create',
                    'subject_type' => 'Backup',
                    'subject_id' => null,
                    'description' => "Membuat backup terkompresi {$result['file_name']} ({$sizeMb} MB)",
                    'ip_address' => null,
                ]);
            } catch (Throwable $e) {
                // Non-blocking audit log
            }
        } else {
            $this->setStatus([
                'status' => 'failed',
                'step' => 'Gagal',
                'include_recordings' => $this->includeRecordings,
                'started_at' => $startedAt,
                'finished_at' => now()->toIso8601String(),
                'file_name' => null,
                'size_bytes' => 0,
                'error' => $result['error'],
                'requested_by' => $this->requestedBy,
            ]);
        }

        Cache::forget('dirsize:' . md5(storage_path('app/private/backups')));
        Cache::forget('admin:notifications:v1');
    }

    public function failed(?Throwable $exception): void
    {
        Log::error('CreateBackupJob failed: ' . ($exception?->getMessage() ?? 'Unknown error'));

        $this->setStatus([
            'status' => 'failed',
            'step' => 'Gagal',
            'include_recordings' => $this->includeRecordings,
            'started_at' => now()->toIso8601String(),
            'finished_at' => now()->toIso8601String(),
            'file_name' => null,
            'size_bytes' => 0,
            'error' => $exception?->getMessage() ?? 'Backup job berhenti tidak terduga.',
            'requested_by' => $this->requestedBy,
        ]);
    }

    private function setStatus(array $payload): void
    {
        Cache::put(self::STATUS_CACHE_KEY, $payload, 3600);
    }
}
