<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\SiteSetting;
use App\Services\AiSummaryService;
use App\Support\PublicCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SiteSettingController extends Controller
{
    public function edit()
    {
        $isSuperAdmin = request()->user()?->hasRole('super-admin') ?? false;

        $lastBackup = null;
        if ($isSuperAdmin) {
            $dir = storage_path('app/private/backups');
            $files = is_dir($dir) ? (glob($dir . '/backup_*.tar.gz') ?: []) : [];
            if (! empty($files)) {
                usort($files, fn ($a, $b) => filemtime($b) <=> filemtime($a));
                $latest = $files[0];
                $lastBackup = [
                    'file_name' => basename($latest),
                    'size_bytes' => (int) (@filesize($latest) ?: 0),
                    'created_at' => date('c', (int) (@filemtime($latest) ?: time())),
                ];
            }
            $jobStatus = \Illuminate\Support\Facades\Cache::get(\App\Jobs\CreateBackupJob::STATUS_CACHE_KEY);
        } else {
            $jobStatus = null;
        }

        return Inertia::render('settings/site', [
            'settings' => SiteSetting::allCached(),
            'aiSettings' => $isSuperAdmin ? SiteSetting::getAiPublicMeta() : null,
            'backupSettings' => $isSuperAdmin ? SiteSetting::getBackupConfig() : null,
            'lastBackup' => $lastBackup,
            'backupJobStatus' => is_array($jobStatus) ? $jobStatus : null,
            'canManageAi' => $isSuperAdmin,
        ]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'site_name' => 'required|string|max:120',
            'site_tagline' => 'nullable|string|max:255',
            'contact_whatsapp' => 'nullable|string|max:40',
            'contact_email' => 'nullable|email|max:120',
            'social_instagram' => 'nullable|string|max:255',
            'social_youtube' => 'nullable|string|max:255',
            'social_telegram' => 'nullable|string|max:255',
            'whatsapp_channel_url' => 'nullable|string|max:255',
            'announcement_enabled' => 'nullable|boolean',
            'announcement_text' => 'nullable|string|max:255',
            'announcement_url' => 'nullable|string|max:255',
            'quran_promo_enabled' => 'nullable|boolean',
            'stream_youtube_url' => 'nullable|string|max:255',
        ]);

        SiteSetting::setMany([
            'site_name' => $validated['site_name'],
            'site_tagline' => $validated['site_tagline'] ?? '',
            'contact_whatsapp' => $validated['contact_whatsapp'] ?? '',
            'contact_email' => $validated['contact_email'] ?? '',
            'social_instagram' => $validated['social_instagram'] ?? '',
            'social_youtube' => $validated['social_youtube'] ?? '',
            'social_telegram' => $validated['social_telegram'] ?? '',
            'whatsapp_channel_url' => $validated['whatsapp_channel_url'] ?? '',
            'announcement_enabled' => $request->boolean('announcement_enabled'),
            'announcement_text' => $validated['announcement_text'] ?? '',
            'announcement_url' => $validated['announcement_url'] ?? '',
            'quran_promo_enabled' => $request->boolean('quran_promo_enabled'),
            'stream_youtube_url' => $validated['stream_youtube_url'] ?? '',
        ], 'general');

        PublicCache::flush();

        ActivityLog::record(
            'settings.update',
            'Memperbarui pengaturan situs (' . $validated['site_name'] . ')',
            'SiteSetting',
        );

        flashMessage('Success', 'Pengaturan situs berhasil disimpan');

        return back();
    }

    public function updateAi(Request $request)
    {
        $validated = $request->validate([
            'ai_enabled' => 'boolean',
            'ai_provider' => 'required|in:gemini,openai,groq,openrouter,custom',
            'ai_base_url' => 'nullable|url|max:500',
            'ai_model' => 'nullable|string|max:120',
            'ai_api_key' => 'nullable|string|max:500',
            'ai_system_prompt' => 'nullable|string|max:1000',
        ]);

        if ($validated['ai_provider'] === 'custom' && empty($validated['ai_base_url'])) {
            return back()->withErrors(['ai_base_url' => 'Base URL wajib diisi untuk provider Custom.']);
        }

        SiteSetting::saveAiConfig($validated);

        ActivityLog::record(
            'settings.ai_update',
            'Memperbarui konfigurasi AI BYOK (' . $validated['ai_provider'] . ')',
            'SiteSetting',
        );

        flashMessage('Success', 'Pengaturan AI BYOK berhasil disimpan (API key terenkripsi).');

        return back();
    }

    public function clearAiKey()
    {
        SiteSetting::clearAiKey();

        ActivityLog::record('settings.ai_clear_key', 'Menghapus API key AI BYOK', 'SiteSetting');
        flashMessage('Success', 'API key AI berhasil dihapus.');

        return back();
    }

    public function testAi(AiSummaryService $ai): JsonResponse
    {
        try {
            $reply = $ai->testConnection();
            ActivityLog::record('settings.ai_test', 'Tes koneksi AI BYOK berhasil', 'SiteSetting');
            return response()->json(['ok' => true, 'message' => $reply]);
        } catch (\Throwable $e) {
            return response()->json(['ok' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function updateBackup(Request $request)
    {
        $validated = $request->validate([
            'auto_enabled' => 'boolean',
            'frequency' => 'required|in:daily,weekly,monthly',
            'day_of_week' => 'required|integer|min:0|max:6',
            'time_wita' => ['required', 'regex:/^\d{2}:\d{2}$/'],
            'include_recordings' => 'boolean',
            'retention_count' => 'required|integer|min:1|max:30',
        ]);

        SiteSetting::saveBackupConfig($validated);

        ActivityLog::record(
            'settings.backup_update',
            'Memperbarui pengaturan backup otomatis (' . $validated['frequency'] . ', ' . $validated['time_wita'] . ' WITA, retensi ' . $validated['retention_count'] . ')',
            'SiteSetting',
        );

        flashMessage('Success', 'Pengaturan backup otomatis berhasil disimpan.');

        return back();
    }
}
