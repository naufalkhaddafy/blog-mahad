<?php


use App\Http\Controllers\BackupController;
use App\Http\Controllers\BannerController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ChannelController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FeedController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\RadioController;
use App\Http\Controllers\RecordingController;
use App\Http\Controllers\SitemapController;
use App\Http\Controllers\TagController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;

// route::get('/test-n8n', function () {

//     Http::post(env('N8N_WEBHOOK_URL'), [
//         'channel' => "Radio Islam Sangatta",
//         'description' => 'Al Ustadz Abu Nasim Mukhtar Hafidazahullah - Di Tepi Shubuh Merangkai Doa Harap Nyata Sesi 3',
//     ]);
//     // dd(env('N8N_WEBHOOK_URL'));
//     dd(str_ireplace(['live', 'onair'], '', $newTitle));
// })->name('index');

Route::middleware([\App\Http\Middleware\TrackPageVisit::class])->group(function () {
    Route::get('/', [BlogController::class, 'home'])->name('home');
    Route::get('/belajar-islam', [BlogController::class, 'list'])->name('blog.list');
    Route::get('/radio-online', [RadioController::class, 'index']);
    Route::get('/audio', [RecordingController::class, 'publicIndex'])->name('audio');
    Route::get('/jadwal-kajian', [\App\Http\Controllers\KajianScheduleController::class, 'publicIndex'])->name('schedules.public');
    Route::get('/jadwal-kajian.ics', [\App\Http\Controllers\KajianScheduleController::class, 'downloadAllIcs'])->name('schedules.ics.all');
    Route::get('/jadwal-kajian/{schedule}/ics', [\App\Http\Controllers\KajianScheduleController::class, 'downloadIcs'])->name('schedules.ics');
    Route::get('/al-quran', [BlogController::class, 'quran'])->name('quran');
});

Route::get('/stream-recording/{recording}', [RecordingController::class, 'stream'])->name('recordings.stream');
Route::get('/sitemap.xml', [SitemapController::class, 'index']);
Route::get('/sitemap-pages.xml', [SitemapController::class, 'pages']);
Route::get('/sitemap-posts.xml', [SitemapController::class, 'posts']);
Route::get('/feed.xml', [FeedController::class, 'index'])->name('feed');
Route::get('/api/search', [BlogController::class, 'search'])
    ->middleware('throttle:60,1')
    ->name('api.search');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('api/admin/search', [\App\Http\Controllers\AdminUtilityController::class, 'search'])->name('admin.search');
    Route::get('api/admin/notifications', [\App\Http\Controllers\AdminUtilityController::class, 'notifications'])->name('admin.notifications');
    Route::get('visitors', [\App\Http\Controllers\MonitoringController::class, 'visitors'])->name('monitoring.visitors');
    Route::get('visitors/export', [\App\Http\Controllers\MonitoringController::class, 'exportVisitors'])->name('monitoring.visitors.export');
    Route::get('log', [\App\Http\Controllers\MonitoringController::class, 'logs'])->name('monitoring.logs')->middleware('role:super-admin');
    Route::get('log/download', [\App\Http\Controllers\MonitoringController::class, 'downloadLog'])->name('monitoring.logs.download')->middleware('role:super-admin');
    Route::get('system-health', [\App\Http\Controllers\MonitoringController::class, 'health'])->name('monitoring.health')->middleware('role:super-admin');
    Route::post('system-health/clear-cache', [\App\Http\Controllers\MonitoringController::class, 'clearCache'])->name('monitoring.health.clear-cache')->middleware('role:super-admin');
    Route::post('system-health/cleanup-audio', [\App\Http\Controllers\MonitoringController::class, 'cleanupAudio'])->name('monitoring.health.cleanup-audio')->middleware('role:super-admin');
    Route::post('system-health/test-webhook', [\App\Http\Controllers\MonitoringController::class, 'testWebhook'])->name('monitoring.health.test-webhook')->middleware('role:super-admin');
    Route::get('activity-logs', [\App\Http\Controllers\MonitoringController::class, 'activities'])->name('monitoring.activities')->middleware('role:super-admin');
    Route::get('changelog', [\App\Http\Controllers\MonitoringController::class, 'changelog'])->name('monitoring.changelog');
    Route::post('schedules/ai/parse', [\App\Http\Controllers\KajianScheduleController::class, 'parseWithAi'])->name('schedules.ai.parse');
    Route::post('schedules/ai/summary', [\App\Http\Controllers\KajianScheduleController::class, 'summaryWithAi'])->name('schedules.ai.summary');
    Route::resource('schedules', \App\Http\Controllers\KajianScheduleController::class)->except('create', 'show', 'edit');
    Route::post('schedules/{schedule}/toggle', [\App\Http\Controllers\KajianScheduleController::class, 'toggle'])->name('schedules.toggle');
    Route::resource('category', CategoryController::class)->except('show', 'edit', 'create');
    Route::post('/posts/autosave/{post?}', [PostController::class, 'autosave'])->name('posts.autosave');
    Route::post('/posts/bulk-action', [PostController::class, 'bulkAction'])->name('posts.bulk-action');
    Route::post('/posts/{id}/restore', [PostController::class, 'restore'])->name('posts.restore');
    Route::delete('/posts/{id}/force-delete', [PostController::class, 'forceDelete'])->name('posts.force-delete');
    Route::resource('posts', PostController::class);
    Route::resource('tag', TagController::class)->except('show', 'edit', 'create');
    Route::resource('banner', BannerController::class)->except('show', 'edit', 'create');
    Route::post('/banner/reorder', [BannerController::class, 'reorder'])->name('banner.reorder');
    Route::resource('users', UserController::class)->except('create', 'show', 'edit')->middleware('role:super-admin');
    Route::post('/users/{user}/toggle-suspend', [UserController::class, 'toggleSuspend'])->name('users.toggle-suspend')->middleware('role:super-admin');
    Route::resource('channels', ChannelController::class)->except('create', 'show', 'edit');
    Route::post('/channels/change-status', [ChannelController::class, 'status'])->name('channel.change.status');
    Route::post('/channels/{channel}/toggle-auto-record', [ChannelController::class, 'toggleAutoRecord'])->name('channel.toggle.auto-record');
    Route::get('radio/live-stream', [ChannelController::class, 'liveStream'])->name('radio.live-stream');
    Route::post('/recordings/bulk-publish', [RecordingController::class, 'bulkPublish'])->name('recordings.bulk-publish');
    Route::post('/recordings/bulk-normalize-title', [RecordingController::class, 'bulkNormalizeTitle'])->name('recordings.bulk-normalize-title');
    Route::delete('/recordings/bulk-delete', [RecordingController::class, 'bulkDestroy'])->name('recordings.bulk-destroy');
    Route::resource('recordings', RecordingController::class)->except('create', 'show');
    Route::post('/recordings/{recording}/trim', [RecordingController::class, 'trim'])->name('recordings.trim');
    Route::post('/recordings/{recording}/stop', [RecordingController::class, 'stop'])->name('recordings.stop');

    // Backup & Restore (super-admin only)
    Route::middleware('role:super-admin')->group(function () {
        Route::get('backup', [BackupController::class, 'index'])->name('backup.index');
        Route::get('backup/status', [BackupController::class, 'status'])->name('backup.status');
        Route::post('backup/create', [BackupController::class, 'createBackup'])->name('backup.create');
        Route::get('backup/download/{folder}/{type}', [BackupController::class, 'download'])->name('backup.download');
        Route::post('backup/restore-database', [BackupController::class, 'restoreDatabase'])->name('backup.restore-database');
        Route::post('backup/restore-images', [BackupController::class, 'restoreImages'])->name('backup.restore-images');
        Route::post('backup/restore-archive', [BackupController::class, 'restoreArchive'])->name('backup.restore-archive');
        Route::post('backup/restore-existing/{folder}', [BackupController::class, 'restoreExisting'])->name('backup.restore-existing');
        Route::delete('backup/{folder}', [BackupController::class, 'delete'])->name('backup.delete');
    });
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';

Route::middleware([\App\Http\Middleware\TrackPageVisit::class])->group(function () {
    Route::get('/{post:slug}', [BlogController::class, 'show'])->name('blog.show');
});
