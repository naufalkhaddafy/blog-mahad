<?php

namespace App\Console\Commands;

use App\Models\Recording;
use App\Support\PublicCache;
use App\Support\RecordingMetadataParser;
use Illuminate\Console\Command;

class BackfillRecordingMetadata extends Command
{
    protected $signature = 'recordings:backfill-metadata {--force : Timpa field yang sudah terisi} {--normalize : Sekaligus rapikan string title} {--with-duration : Baca durasi audio dari file menggunakan ffprobe} {--dry-run : Lihat pratinjau tanpa menyimpan}';

    protected $description = 'Ekstrak otomatis speaker, kitab, location, type, dan recorded_at dari judul rekaman audio.';

    public function handle(): int
    {
        $force = (bool) $this->option('force');
        $normalize = (bool) $this->option('normalize');
        $withDuration = (bool) $this->option('with-duration');
        $dryRun = (bool) $this->option('dry-run');
        $ffprobeAvailable = $withDuration && $this->hasFfprobe();

        if ($withDuration && ! $ffprobeAvailable) {
            $this->warn('ffprobe tidak ditemukan — melewati pembacaan durasi audio.');
        }

        $total = 0;
        $updated = 0;
        $durationFilled = 0;

        Recording::query()->orderBy('id')->chunkById(200, function ($rows) use (&$total, &$updated, &$durationFilled, $force, $normalize, $ffprobeAvailable, $dryRun) {
            foreach ($rows as $rec) {
                $total++;
                $parsed = RecordingMetadataParser::parse((string) $rec->title, $rec->created_at);
                $changes = [];

                if ($normalize && $parsed['clean_title'] !== '' && $parsed['clean_title'] !== $rec->title) {
                    $changes['title'] = $parsed['clean_title'];
                }
                if (($force || empty($rec->speaker)) && $parsed['speaker']) {
                    $changes['speaker'] = $parsed['speaker'];
                }
                if (($force || empty($rec->kitab)) && $parsed['kitab']) {
                    $changes['kitab'] = $parsed['kitab'];
                } elseif ($force && $parsed['kitab'] === null && $rec->kitab !== null && mb_strtolower(trim($rec->kitab)) === 'kitab') {
                    $changes['kitab'] = null;
                }
                if (($force || empty($rec->location)) && $parsed['location']) {
                    $changes['location'] = $parsed['location'];
                } elseif ($force && $parsed['location'] === null && $rec->location !== null && str_contains($rec->location, '%')) {
                    $changes['location'] = null;
                }
                if ($force || empty($rec->type) || $rec->type === 'rutin') {
                    if ($parsed['type'] && $parsed['type'] !== $rec->type) {
                        $changes['type'] = $parsed['type'];
                    }
                }
                if (($force || empty($rec->recorded_at)) && $parsed['recorded_at']) {
                    $changes['recorded_at'] = $parsed['recorded_at'];
                }
                if ($ffprobeAvailable && ($force || empty($rec->duration)) && $rec->status !== 'recording' && ! empty($rec->file_path)) {
                    $absPath = storage_path('app/public/' . $rec->file_path);
                    $probed = $this->probeDuration($absPath);
                    if ($probed !== null && $probed > 0) {
                        $changes['duration'] = $probed;
                        $durationFilled++;
                    }
                }

                if (! empty($changes)) {
                    $updated++;
                    if ($dryRun) {
                        $this->line("#{$rec->id}: " . json_encode($changes, JSON_UNESCAPED_UNICODE));
                    } else {
                        $rec->timestamps = false;
                        $rec->update($changes);
                    }
                }
            }
        });

        if (! $dryRun && $updated > 0) {
            PublicCache::flush();
        }

        $mode = $dryRun ? '[DRY-RUN] ' : '';
        $durInfo = $ffprobeAvailable ? " (durasi terisi: {$durationFilled})" : '';
        $this->info("{$mode}Selesai: {$updated} dari {$total} rekaman diperbarui{$durInfo}.");

        return self::SUCCESS;
    }

    private function hasFfprobe(): bool
    {
        $out = @shell_exec('command -v ffprobe 2>/dev/null');

        return is_string($out) && trim($out) !== '';
    }

    private function probeDuration(string $absPath): ?int
    {
        if (! is_file($absPath)) {
            return null;
        }

        $cmd = 'ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 ' . escapeshellarg($absPath) . ' 2>/dev/null';
        $output = @shell_exec($cmd);
        if (! is_string($output) || trim($output) === '') {
            return null;
        }

        $seconds = (float) trim($output);
        if ($seconds <= 0) {
            return null;
        }

        return (int) round($seconds);
    }
}
