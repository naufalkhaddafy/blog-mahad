<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Artisan::command('inspire', function () {
//     $this->comment(Inspiring::quote());
// })->purpose('Display an inspiring quote');
Schedule::call(function () {
    $channels = \App\Models\Channel::whereNotIn('status', [\App\Enums\ChannelStatus::Unactive])->get();
    foreach ($channels as $channel) {
        \App\Jobs\ProcessChannelStatsJob::dispatch($channel);
    }
})->everyMinute()->name('shoutcast:compare');

Schedule::command('queue:prune-failed --hours=168')
    ->daily()
    ->name('queue:prune-failed');

// Dynamic automatic compressed backup configured from /settings/site (WITA timezone)
try {
    $backupCfg = \App\Models\SiteSetting::getBackupConfig();
    if ($backupCfg['auto_enabled']) {
        $event = Schedule::job(new \App\Jobs\CreateBackupJob($backupCfg['include_recordings'], null))
            ->timezone('Asia/Makassar')
            ->name('backup:auto');

        if ($backupCfg['frequency'] === 'daily') {
            $event->dailyAt($backupCfg['time_wita']);
        } elseif ($backupCfg['frequency'] === 'monthly') {
            $event->monthlyOn(1, $backupCfg['time_wita']);
        } else {
            $event->weeklyOn($backupCfg['day_of_week'], $backupCfg['time_wita']);
        }
    }
} catch (\Throwable $e) {
    // Fallback safely if database/migrations are not ready yet (e.g. build/install phase)
}
