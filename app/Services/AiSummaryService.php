<?php

namespace App\Services;

use App\Models\SiteSetting;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AiSummaryService
{
    public const DEFAULT_MODELS = [
        'gemini' => 'gemini-2.0-flash',
        'openai' => 'gpt-4o-mini',
        'groq' => 'llama-3.3-70b-versatile',
        'openrouter' => 'openai/gpt-4o-mini',
        'custom' => 'gpt-4o-mini',
    ];

    public function testConnection(): string
    {
        $cfg = SiteSetting::getAiConfig();
        if ($cfg['api_key'] === '') {
            throw new RuntimeException('API key AI belum disimpan.');
        }

        $reply = $this->chat(
            $cfg,
            'Jawab singkat dalam Bahasa Indonesia.',
            'Balas tepat satu kalimat singkat bahwa koneksi AI berhasil.'
        );

        return trim($reply) ?: 'Koneksi berhasil.';
    }

    /**
     * Parse raw kajian announcement text into structured schedule fields + summary.
     *
     * @return array<string, mixed>
     */
    public function parseScheduleText(string $rawText): array
    {
        $cfg = SiteSetting::getAiConfig();
        if (!SiteSetting::isAiReady()) {
            throw new RuntimeException('Fitur AI belum aktif atau API key belum diatur di Pengaturan Situs.');
        }

        $extra = $cfg['system_prompt'] !== '' ? "\nInstruksi tambahan admin: {$cfg['system_prompt']}" : '';

        $system = <<<PROMPT
Anda adalah asisten admin Kajian Islam Sangatta.
Ekstrak informasi jadwal kajian dari teks pengumuman berikut ke JSON VALID SAJA (tanpa markdown codefence, tanpa komentar).
Gunakan format JSON persis dengan key berikut:
{
  "title": "string (judul/tema kajian)",
  "speaker": "string (nama ustadz/pemateri, kosongkan jika tidak ada)",
  "kitab": "string (nama kitab, kosongkan jika tidak ada)",
  "type": "rutin, spesial, atau dauroh",
  "day_of_week": "salah satu dari: Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Ahad (kosongkan jika bukan rutin)",
  "schedule_date": "YYYY-MM-DD jika ada tanggal spesifik, selain itu kosong",
  "start_time": "HH:MM (24 jam, misal 18:30, kosong jika tidak ada)",
  "end_time": "HH:MM (24 jam, kosong jika tidak ada)",
  "location": "nama masjid/lokasi",
  "maps_url": "URL Google Maps jika ada, selain itu kosong",
  "notes": "catatan penting singkat (misal khusus akhwat/terbuka untuk umum/bawa alat tulis)",
  "summary": "ringkasan 2-3 kalimat rapi dalam Bahasa Indonesia"
}
{$extra}
PROMPT;

        $content = $this->chat($cfg, $system, $rawText, true);
        $decoded = $this->extractJsonObject($content);

        $allowedDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];
        $day = (string) ($decoded['day_of_week'] ?? '');
        if ($day === 'Minggu') {
            $day = 'Ahad';
        }
        if (!in_array($day, $allowedDays, true)) {
            $day = '';
        }

        $type = strtolower((string) ($decoded['type'] ?? 'rutin'));
        if (!in_array($type, ['rutin', 'spesial', 'dauroh'], true)) {
            $type = !empty($decoded['schedule_date']) ? 'spesial' : 'rutin';
        }

        $date = (string) ($decoded['schedule_date'] ?? '');
        if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $date = '';
        }

        $maps = trim((string) ($decoded['maps_url'] ?? ''));
        if ($maps !== '' && !filter_var($maps, FILTER_VALIDATE_URL)) {
            $maps = '';
        }

        return [
            'title' => trim((string) ($decoded['title'] ?? '')),
            'speaker' => trim((string) ($decoded['speaker'] ?? '')),
            'kitab' => trim((string) ($decoded['kitab'] ?? '')),
            'type' => $type,
            'day_of_week' => $day,
            'schedule_date' => $date,
            'start_time' => trim((string) ($decoded['start_time'] ?? '')),
            'end_time' => trim((string) ($decoded['end_time'] ?? '')),
            'location' => trim((string) ($decoded['location'] ?? '')),
            'maps_url' => $maps,
            'notes' => trim((string) ($decoded['notes'] ?? '')),
            'summary' => trim((string) ($decoded['summary'] ?? '')),
        ];
    }

    /**
     * Generate a neat WhatsApp-friendly summary of active kajian schedules.
     */
    public function summarizeSchedules(Collection $schedules): string
    {
        $cfg = SiteSetting::getAiConfig();
        if (!SiteSetting::isAiReady()) {
            throw new RuntimeException('Fitur AI belum aktif atau API key belum diatur di Pengaturan Situs.');
        }

        if ($schedules->isEmpty()) {
            throw new RuntimeException('Belum ada jadwal kajian aktif untuk diringkas.');
        }

        $lines = $schedules->map(function ($s, $i) {
            $when = $s->type === 'rutin'
                ? 'Setiap ' . ($s->day_of_week ?: '-')
                : ($s->schedule_date ? $s->schedule_date->format('Y-m-d') : '-');
            $time = trim(($s->start_time ?: '') . ($s->end_time ? ' - ' . $s->end_time : ''));
            return ($i + 1) . '. [' . strtoupper($s->type) . "] {$s->title}"
                . ($s->speaker ? " | Pemateri: {$s->speaker}" : '')
                . ($s->kitab ? " | Kitab: {$s->kitab}" : '')
                . " | Waktu: {$when}" . ($time ? " pukul {$time} WITA" : '')
                . ($s->location ? " | Lokasi: {$s->location}" : '')
                . ($s->maps_url ? " | Maps: {$s->maps_url}" : '')
                . ($s->notes ? " | Catatan: {$s->notes}" : '');
        })->implode("\n");

        $extra = $cfg['system_prompt'] !== '' ? "\nInstruksi tambahan admin: {$cfg['system_prompt']}" : '';
        $system = <<<PROMPT
Anda adalah asisten dakwah Kajian Islam Sangatta.
Susun ringkasan jadwal kajian berikut menjadi pesan pengumuman WhatsApp yang rapi, sopan, islami, mudah dibaca (gunakan format tebal *teks* khas WhatsApp seperlunya, emoji secukupnya), pisahkan Jadwal Rutin dan Kajian Spesial jika ada keduanya, dan akhiri dengan ajakan hadir serta doa singkat.
Jangan mengarang jadwal atau informasi yang tidak ada di data.{$extra}
PROMPT;

        return trim($this->chat($cfg, $system, $lines));
    }

    /**
     * @param  array{provider: string, base_url: string, model: string, api_key: string}  $cfg
     */
    private function chat(array $cfg, string $systemPrompt, string $userPrompt, bool $jsonMode = false): string
    {
        $provider = $cfg['provider'] ?: 'gemini';
        $model = $cfg['model'] ?: (self::DEFAULT_MODELS[$provider] ?? 'gpt-4o-mini');

        if ($provider === 'gemini') {
            $base = $cfg['base_url'] !== ''
                ? rtrim($cfg['base_url'], '/')
                : 'https://generativelanguage.googleapis.com/v1beta';
            $url = "{$base}/models/" . rawurlencode($model) . ':generateContent';

            $payload = [
                'systemInstruction' => [
                    'parts' => [['text' => $systemPrompt]],
                ],
                'contents' => [
                    ['role' => 'user', 'parts' => [['text' => $userPrompt]]],
                ],
                'generationConfig' => [
                    'temperature' => $jsonMode ? 0.1 : 0.4,
                    'maxOutputTokens' => 1200,
                ],
            ];
            if ($jsonMode) {
                $payload['generationConfig']['responseMimeType'] = 'application/json';
            }

            $resp = Http::timeout(30)
                ->withQueryParameters(['key' => $cfg['api_key']])
                ->post($url, $payload);

            if (!$resp->successful()) {
                $msg = $resp->json('error.message') ?? ('HTTP ' . $resp->status());
                throw new RuntimeException("Gemini API gagal: {$msg}");
            }

            return (string) ($resp->json('candidates.0.content.parts.0.text') ?? '');
        }

        // OpenAI-compatible providers (openai, groq, openrouter, custom)
        $endpoint = match ($provider) {
            'groq' => 'https://api.groq.com/openai/v1/chat/completions',
            'openrouter' => 'https://openrouter.ai/api/v1/chat/completions',
            'custom' => rtrim($cfg['base_url'], '/') . (str_ends_with(rtrim($cfg['base_url'], '/'), '/chat/completions') ? '' : '/chat/completions'),
            default => ($cfg['base_url'] !== '' ? rtrim($cfg['base_url'], '/') . '/chat/completions' : 'https://api.openai.com/v1/chat/completions'),
        };

        $payload = [
            'model' => $model,
            'messages' => [
                ['role' => 'system', 'content' => $systemPrompt],
                ['role' => 'user', 'content' => $userPrompt],
            ],
            'temperature' => $jsonMode ? 0.1 : 0.4,
            'stream' => false,
        ];
        if ($jsonMode && in_array($provider, ['openai', 'groq'], true)) {
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $headers = [
            'Authorization' => 'Bearer ' . $cfg['api_key'],
            'Accept' => 'application/json',
        ];
        if ($provider === 'openrouter') {
            $headers['HTTP-Referer'] = (string) config('app.url');
            $headers['X-Title'] = 'Kajian Islam Sangatta Admin';
        }

        $resp = Http::timeout(30)->withHeaders($headers)->post($endpoint, $payload);

        if (!$resp->successful()) {
            $msg = $resp->json('error.message') ?? ('HTTP ' . $resp->status());
            throw new RuntimeException("AI API ({$provider}) gagal: {$msg}");
        }

        return (string) ($resp->json('choices.0.message.content') ?? '');
    }

    private function extractJsonObject(string $raw): array
    {
        $clean = trim($raw);
        $clean = preg_replace('/^```(?:json)?\s*/i', '', $clean) ?? $clean;
        $clean = preg_replace('/\s*```$/', '', $clean) ?? $clean;

        $decoded = json_decode(trim($clean), true);
        if (is_array($decoded)) {
            return $decoded;
        }

        if (preg_match('/\{[\s\S]*\}/', $clean, $m)) {
            $decoded = json_decode($m[0], true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        throw new RuntimeException('Respons AI tidak berformat JSON yang valid.');
    }
}
