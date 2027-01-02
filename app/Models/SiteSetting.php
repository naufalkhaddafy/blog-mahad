<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;

class SiteSetting extends Model
{
    public const CACHE_KEY = 'site:settings:v1';

    public const AI_SECRET_KEYS = ['ai_api_key'];

    public const AI_KEYS = [
        'ai_enabled',
        'ai_provider',
        'ai_base_url',
        'ai_model',
        'ai_api_key',
        'ai_system_prompt',
    ];

    public const BACKUP_KEYS = [
        'backup_auto_enabled',
        'backup_frequency',
        'backup_day_of_week',
        'backup_time_wita',
        'backup_include_recordings',
        'backup_retention_count',
    ];

    protected $fillable = ['key', 'value', 'group'];

    public static function defaults(): array
    {
        return [
            'site_name' => 'Kajian Islam Sangatta',
            'site_tagline' => 'Portal kajian Islam ilmiah, radio dakwah, dan arsip rekaman Sangatta.',
            'contact_whatsapp' => '',
            'contact_email' => '',
            'social_instagram' => '',
            'social_youtube' => '',
            'social_telegram' => '',
            'whatsapp_channel_url' => '',
            'announcement_enabled' => '0',
            'announcement_text' => '',
            'announcement_url' => '',
            'quran_promo_enabled' => '1',
            'stream_youtube_url' => '',
        ];
    }

    /**
     * Public-safe cached site settings (NEVER includes AI/secret keys).
     */
    public static function allCached(): array
    {
        return Cache::remember(self::CACHE_KEY, 3600, function () {
            $defaults = self::defaults();
            try {
                if (!Schema::hasTable('site_settings')) {
                    return $defaults;
                }
                $stored = self::query()
                    ->whereNotIn('group', ['ai', 'backup'])
                    ->whereNotIn('key', array_merge(self::AI_KEYS, self::BACKUP_KEYS))
                    ->pluck('value', 'key')
                    ->all();
                return array_merge($defaults, array_map(fn ($v) => $v ?? '', $stored));
            } catch (\Throwable $e) {
                return $defaults;
            }
        });
    }

    public static function getValue(string $key, ?string $default = null): ?string
    {
        $all = self::allCached();
        return $all[$key] ?? $default;
    }

    public static function setMany(array $values, string $group = 'general'): void
    {
        foreach ($values as $key => $value) {
            if (in_array($key, self::AI_KEYS, true) || in_array($key, self::BACKUP_KEYS, true)) {
                continue;
            }
            self::updateOrCreate(
                ['key' => $key],
                ['value' => is_bool($value) ? ($value ? '1' : '0') : ($value === null ? '' : (string) $value), 'group' => $group]
            );
        }
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * Decrypted BYOK AI configuration (server-side only).
     *
     * @return array{enabled: bool, provider: string, base_url: string, model: string, api_key: string, system_prompt: string}
     */
    public static function getAiConfig(): array
    {
        $defaults = [
            'enabled' => false,
            'provider' => 'gemini',
            'base_url' => '',
            'model' => 'gemini-2.0-flash',
            'api_key' => '',
            'system_prompt' => '',
        ];

        try {
            if (!Schema::hasTable('site_settings')) {
                return $defaults;
            }
            $rows = self::query()->whereIn('key', self::AI_KEYS)->pluck('value', 'key')->all();
        } catch (\Throwable $e) {
            return $defaults;
        }

        $apiKey = '';
        if (!empty($rows['ai_api_key'])) {
            try {
                $apiKey = Crypt::decryptString((string) $rows['ai_api_key']);
            } catch (\Throwable $e) {
                $apiKey = '';
            }
        }

        return [
            'enabled' => ($rows['ai_enabled'] ?? '0') === '1',
            'provider' => (string) ($rows['ai_provider'] ?? 'gemini'),
            'base_url' => trim((string) ($rows['ai_base_url'] ?? '')),
            'model' => trim((string) ($rows['ai_model'] ?? 'gemini-2.0-flash')),
            'api_key' => $apiKey,
            'system_prompt' => trim((string) ($rows['ai_system_prompt'] ?? '')),
        ];
    }

    /**
     * Automated backup configuration (server-side / super-admin only).
     *
     * @return array{auto_enabled: bool, frequency: string, day_of_week: int, time_wita: string, include_recordings: bool, retention_count: int}
     */
    public static function getBackupConfig(): array
    {
        $defaults = [
            'auto_enabled' => true,
            'frequency' => 'weekly',
            'day_of_week' => 0, // 0 = Sunday (Ahad)
            'time_wita' => '02:00',
            'include_recordings' => false,
            'retention_count' => 4,
        ];

        try {
            if (!Schema::hasTable('site_settings')) {
                return $defaults;
            }
            $rows = self::query()->whereIn('key', self::BACKUP_KEYS)->pluck('value', 'key')->all();
        } catch (\Throwable $e) {
            return $defaults;
        }

        $freq = (string) ($rows['backup_frequency'] ?? $defaults['frequency']);
        if (!in_array($freq, ['daily', 'weekly', 'monthly'], true)) {
            $freq = 'weekly';
        }

        $dow = (int) ($rows['backup_day_of_week'] ?? $defaults['day_of_week']);
        $dow = max(0, min(6, $dow));

        $time = (string) ($rows['backup_time_wita'] ?? $defaults['time_wita']);
        if (!preg_match('/^\d{2}:\d{2}$/', $time)) {
            $time = '02:00';
        }

        $retention = (int) ($rows['backup_retention_count'] ?? $defaults['retention_count']);
        $retention = max(1, min(30, $retention));

        return [
            'auto_enabled' => array_key_exists('backup_auto_enabled', $rows)
                ? $rows['backup_auto_enabled'] === '1'
                : $defaults['auto_enabled'],
            'frequency' => $freq,
            'day_of_week' => $dow,
            'time_wita' => $time,
            'include_recordings' => ($rows['backup_include_recordings'] ?? '0') === '1',
            'retention_count' => $retention,
        ];
    }

    public static function saveBackupConfig(array $data): void
    {
        $pairs = [
            'backup_auto_enabled' => !empty($data['auto_enabled']) ? '1' : '0',
            'backup_frequency' => in_array($data['frequency'] ?? 'weekly', ['daily', 'weekly', 'monthly'], true)
                ? (string) $data['frequency']
                : 'weekly',
            'backup_day_of_week' => (string) max(0, min(6, (int) ($data['day_of_week'] ?? 0))),
            'backup_time_wita' => preg_match('/^\d{2}:\d{2}$/', (string) ($data['time_wita'] ?? ''))
                ? (string) $data['time_wita']
                : '02:00',
            'backup_include_recordings' => !empty($data['include_recordings']) ? '1' : '0',
            'backup_retention_count' => (string) max(1, min(30, (int) ($data['retention_count'] ?? 4))),
        ];

        foreach ($pairs as $key => $value) {
            self::updateOrCreate(
                ['key' => $key],
                ['value' => $value, 'group' => 'backup'],
            );
        }
    }

    /**
     * Safe masked AI config for rendering in the Admin Settings UI (never returns raw key).
     */
    public static function getAiPublicMeta(): array
    {
        $cfg = self::getAiConfig();
        $keyLen = strlen($cfg['api_key']);
        $hint = '';
        if ($keyLen > 8) {
            $hint = substr($cfg['api_key'], 0, 4) . '…' . substr($cfg['api_key'], -4);
        } elseif ($keyLen > 0) {
            $hint = str_repeat('•', min($keyLen, 8));
        }

        return [
            'ai_enabled' => $cfg['enabled'],
            'ai_provider' => $cfg['provider'],
            'ai_base_url' => $cfg['base_url'],
            'ai_model' => $cfg['model'],
            'ai_system_prompt' => $cfg['system_prompt'],
            'has_ai_api_key' => $keyLen > 0,
            'ai_api_key_hint' => $hint,
        ];
    }

    public static function saveAiConfig(array $values): void
    {
        $fields = [
            'ai_enabled' => !empty($values['ai_enabled']) ? '1' : '0',
            'ai_provider' => (string) ($values['ai_provider'] ?? 'gemini'),
            'ai_base_url' => trim((string) ($values['ai_base_url'] ?? '')),
            'ai_model' => trim((string) ($values['ai_model'] ?? '')),
            'ai_system_prompt' => trim((string) ($values['ai_system_prompt'] ?? '')),
        ];

        foreach ($fields as $key => $val) {
            self::updateOrCreate(['key' => $key], ['value' => $val, 'group' => 'ai']);
        }

        // Only overwrite API key if user actually entered a new non-empty value
        if (isset($values['ai_api_key']) && trim((string) $values['ai_api_key']) !== '') {
            self::updateOrCreate(
                ['key' => 'ai_api_key'],
                ['value' => Crypt::encryptString(trim((string) $values['ai_api_key'])), 'group' => 'ai']
            );
        }
    }

    public static function clearAiKey(): void
    {
        self::where('key', 'ai_api_key')->delete();
    }

    public static function isAiReady(): bool
    {
        $cfg = self::getAiConfig();
        if (!$cfg['enabled'] || $cfg['api_key'] === '') {
            return false;
        }
        if ($cfg['provider'] === 'custom' && $cfg['base_url'] === '') {
            return false;
        }
        return true;
    }

    public static function flushCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
