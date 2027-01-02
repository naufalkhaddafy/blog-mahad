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
                    ->where('group', '!=', 'ai')
                    ->whereNotIn('key', self::AI_KEYS)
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
            if (in_array($key, self::AI_KEYS, true)) {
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
