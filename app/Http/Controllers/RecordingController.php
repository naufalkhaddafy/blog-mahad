<?php

namespace App\Http\Controllers;

use App\Models\Recording;
use App\Support\PublicCache;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class RecordingController extends Controller
{
    public function index(Request $request)
    {
        $query = Recording::with('channel')->orderBy('created_at', 'desc');

        if ($request->filled('search')) {
            $term = $request->search;
            $query->where(function ($q) use ($term) {
                $q->where('title', 'like', '%' . $term . '%')
                    ->orWhereHas('channel', fn ($cq) => $cq->where('name', 'like', '%' . $term . '%'));
            });
        }

        if ($request->filled('is_published')) {
            $query->where('is_published', $request->is_published === 'true' || $request->is_published === '1');
        }

        if ($request->filled('date')) {
            $query->whereDate('created_at', $request->date);
        }

        $perPage = $request->input('per_page', 10);
        $recordings = $query->paginate($perPage)->withQueryString();
        $channels = \App\Models\Channel::all();
        
        return Inertia('Recordings/Index', [
            'recordings' => $recordings,
            'channels' => $channels,
            'filters' => [
                'search' => $request->search,
                'is_published' => $request->is_published,
                'date' => $request->date,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function publicIndex(Request $request)
    {
        $query = Recording::with('channel')
            ->where('is_published', true)
            ->orderBy('created_at', 'desc');

        if ($request->filled('search')) {
            $term = $request->search;
            $query->where(function ($q) use ($term) {
                $q->where('title', 'like', '%' . $term . '%')
                    ->orWhereHas('channel', fn ($cq) => $cq->where('name', 'like', '%' . $term . '%'));
            });
        }

        $recordings = $query->get()->map(function ($rec) {
            return [
                'id' => $rec->id,
                'title' => $rec->title,
                'file_path' => $rec->file_path,
                'file_size' => $rec->file_size,
                'created_at' => $rec->created_at->toISOString(),
                'created_at_formatted' => $rec->created_at->translatedFormat('d F Y'),
                'year' => $rec->created_at->format('Y'),
                'channel' => $rec->channel ? ['name' => $rec->channel->name] : null,
            ];
        })->groupBy('year');

        return Inertia('Blogs/AudioKajian/Index', [
            'recordings' => $recordings,
            'search' => $request->search ?? '',
            'meta' => (object) [
                'title' => 'Audio Kajian - Kajian Islam Sangatta',
                'description' => 'Dengarkan koleksi audio kajian Islam ilmiah dari para Asatidz. Tersedia rekaman kajian rutin dan dauroh dari Kajian Islam Sangatta.',
                'url' => url()->current(),
                'image' => asset('assets/logo-kis-share-new.png'),
                'type' => 'website',
            ],
        ]);
    }

    public function stream(Recording $recording)
    {
        $path = storage_path('app/public/' . $recording->file_path);

        if (!file_exists($path)) {
            abort(404, 'Audio file not found.');
        }

        // Count play once per range start (avoid inflating on seek chunks)
        $range = (string) request()->header('Range', '');
        if ($range === '' || str_starts_with($range, 'bytes=0-')) {
            try {
                $cacheKey = 'rec:played:' . $recording->id . ':' . md5((string) request()->ip());
                if (\Illuminate\Support\Facades\Cache::add($cacheKey, 1, 300)) {
                    $recording->increment('play_count');
                }
            } catch (\Throwable $e) {
                // Ignore counter failures
            }
        }

        return response()->file($path);
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'title' => 'required|string|max:255',
                'channel_id' => 'nullable|exists:channels,id',
                'audio' => 'required|mimes:mp3,wav,aac,ogg|max:512000', // max 500MB
                'is_published' => 'boolean',
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Illuminate\Support\Facades\Log::error('Validation failed: ', $e->errors());
            throw $e;
        }

        $file = $request->file('audio');
        $fileName = \Illuminate\Support\Str::slug($request->title . '-' . now()->format('Y-m-d-H-i-s')) . '.' . $file->getClientOriginalExtension();
        $filePath = $file->storeAs('recordings', $fileName, 'public');

        Recording::create([
            'channel_id' => $request->channel_id,
            'title' => $request->title,
            'file_path' => $filePath,
            'file_size' => $file->getSize(),
            'status' => 'completed',
            'is_published' => $request->is_published ?? false,
        ]);

        PublicCache::flush();
        flashMessage('Success', 'Berhasil mengupload rekaman.');

        return back();
    }

    public function edit(Recording $recording)
    {
        $recording->load('channel');

        return Inertia('Recordings/Studio', [
            'recording' => [
                'id' => $recording->id,
                'title' => $recording->title,
                'channel_id' => $recording->channel_id,
                'channel' => $recording->channel ? ['id' => $recording->channel->id, 'name' => $recording->channel->name] : null,
                'file_path' => $recording->file_path,
                'file_size' => (int) $recording->file_size,
                'status' => $recording->status,
                'is_published' => (bool) $recording->is_published,
                'created_at' => $recording->created_at?->toISOString(),
                'updated_at' => $recording->updated_at?->toISOString(),
            ],
            'channels' => \App\Models\Channel::query()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Recording $recording)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'is_published' => 'required|boolean',
            'channel_id' => 'nullable|exists:channels,id',
            'recorded_at' => 'nullable|date',
            'audio' => 'nullable|file|mimes:mp3,wav,aac,ogg,m4a|max:512000',
        ]);

        $payload = [
            'title' => $request->title,
            'is_published' => $request->boolean('is_published'),
        ];

        if ($request->has('channel_id')) {
            $payload['channel_id'] = $request->channel_id ?: null;
        }

        if ($request->filled('recorded_at')) {
            $payload['created_at'] = \Carbon\Carbon::parse($request->recorded_at);
        }

        if ($request->hasFile('audio')) {
            if ($recording->file_path && Storage::disk('public')->exists($recording->file_path)) {
                Storage::disk('public')->delete($recording->file_path);
            }

            $file = $request->file('audio');
            $fileName = \Illuminate\Support\Str::slug($request->title . '-' . now()->format('Y-m-d-H-i-s')) . '.' . $file->getClientOriginalExtension();
            $payload['file_path'] = $file->storeAs('recordings', $fileName, 'public');
            $payload['file_size'] = $file->getSize();
            $payload['status'] = 'completed';
        }

        $recording->update($payload);

        PublicCache::flush();
        \App\Models\ActivityLog::record('recording.update', 'Memperbarui rekaman: ' . $recording->title, 'Recording', $recording->id);
        flashMessage('Success', 'Berhasil memperbarui data rekaman.');

        return back();
    }

    public function destroy(Recording $recording)
    {
        if ($recording->file_path && Storage::disk('public')->exists($recording->file_path)) {
            Storage::disk('public')->delete($recording->file_path);
        }

        $recTitle = $recording->title;
        $recId = $recording->id;
        $recording->delete();

        PublicCache::flush();
        \App\Models\ActivityLog::record('recording.delete', 'Menghapus rekaman: ' . $recTitle, 'Recording', $recId);
        flashMessage('Success', 'Berhasil menghapus rekaman.');

        return back();
    }

    public function bulkDestroy(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer|exists:recordings,id'
        ]);

        $recordings = Recording::whereIn('id', $request->ids)->get();

        foreach ($recordings as $recording) {
            if ($recording->file_path && Storage::disk('public')->exists($recording->file_path)) {
                Storage::disk('public')->delete($recording->file_path);
            }
            $recording->delete();
        }

        PublicCache::flush();
        flashMessage('Success', 'Berhasil menghapus rekaman terpilih.');

        return back();
    }

    public function bulkPublish(Request $request)
    {
        $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:recordings,id',
            'is_published' => 'required|boolean',
        ]);

        $count = Recording::whereIn('id', $request->ids)->update([
            'is_published' => $request->boolean('is_published'),
        ]);

        PublicCache::flush();
        $label = $request->boolean('is_published') ? 'mempublikasikan' : 'menyembunyikan';
        \App\Models\ActivityLog::record('recording.bulk_publish', "Berhasil {$label} {$count} rekaman", 'Recording');
        flashMessage('Success', "Berhasil {$label} {$count} rekaman.");

        return back();
    }

    public function trim(Request $request, Recording $recording)
    {
        $request->validate([
            'start_time' => ['required', 'string', 'regex:/^\d{2}:\d{2}:\d{2}$/'],
            'end_time' => ['required', 'string', 'regex:/^\d{2}:\d{2}:\d{2}$/'],
        ]);

        [$sh, $sm, $ss] = array_map('intval', explode(':', $request->start_time));
        [$eh, $em, $es] = array_map('intval', explode(':', $request->end_time));
        if (($eh * 3600 + $em * 60 + $es) <= ($sh * 3600 + $sm * 60 + $ss)) {
            return back()->withErrors(['message' => 'Waktu selesai harus lebih besar dari waktu mulai.']);
        }

        if (!$recording->file_path || !Storage::disk('public')->exists($recording->file_path)) {
            return back()->withErrors(['message' => 'File rekaman asli tidak ditemukan.']);
        }

        $originalPath = Storage::disk('public')->path($recording->file_path);
        $extension = pathinfo($originalPath, PATHINFO_EXTENSION);
        if (empty($extension)) {
            $extension = 'mp3';
        }

        $tempFileName = 'recordings/' . uniqid('trimmed_') . '.' . $extension;
        $tempPath = Storage::disk('public')->path($tempFileName);

        $start = escapeshellarg($request->start_time);
        $end = escapeshellarg($request->end_time);
        $input = escapeshellarg($originalPath);
        $output = escapeshellarg($tempPath);

        // Run ffmpeg with stream copy for fast trimming
        $command = "ffmpeg -i {$input} -ss {$start} -to {$end} -c copy {$output} 2>&1";
        
        exec($command, $outputLog, $returnCode);

        if ($returnCode !== 0) {
            \Illuminate\Support\Facades\Log::error('FFMPEG Trim failed: ' . implode("\n", $outputLog));
            return back()->withErrors(['message' => 'Gagal memotong audio. Pastikan format waktu benar (HH:MM:SS) dan ffmpeg terinstall.']);
        }

        if (file_exists($tempPath)) {
            // Replace old file with new file
            rename($tempPath, $originalPath);
            
            // Update database with new file size
            $recording->update([
                'file_size' => filesize($originalPath),
            ]);
            
            PublicCache::flush();
            flashMessage('Success', 'Berhasil memotong rekaman audio.');
        } else {
            return back()->withErrors(['message' => 'File hasil potongan tidak ditemukan.']);
        }

        return back();
    }

    public function stop(Recording $recording)
    {
        if ($recording->status !== 'recording') {
            return back()->withErrors(['message' => 'Rekaman ini tidak sedang berjalan.']);
        }

        if ($recording->ffmpeg_pid) {
            if (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') {
                exec("taskkill /F /PID " . escapeshellarg($recording->ffmpeg_pid) . " >NUL 2>&1");
            } else {
                exec("kill -15 " . escapeshellarg($recording->ffmpeg_pid) . " >/dev/null 2>&1");
            }
        }
        
        $absolutePath = storage_path('app/public/' . $recording->file_path);
        $size = file_exists($absolutePath) ? filesize($absolutePath) : 0;

        $recording->update([
            'status' => 'completed',
            'file_size' => $size,
        ]);

        \Illuminate\Support\Facades\Log::info("Manually stopped recording {$recording->id}. File size: {$size} bytes");

        PublicCache::flush();
        flashMessage('Success', 'Berhasil menghentikan rekaman secara manual.');

        return back();
    }

    public function bulkNormalizeTitle(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:recordings,id',
        ]);

        $recordings = Recording::whereIn('id', $validated['ids'])->get();
        $updated = 0;

        foreach ($recordings as $rec) {
            $clean = self::normalizeRecordingTitle((string) $rec->title);
            if ($clean !== '' && $clean !== $rec->title) {
                $rec->update(['title' => $clean]);
                $updated++;
            }
        }

        if ($updated > 0) {
            \App\Models\ActivityLog::record(
                'recording.normalize_title',
                "Menormalisasi judul {$updated} rekaman audio",
                'Recording',
            );
            PublicCache::flush();
        }

        flashMessage(
            'Success',
            $updated > 0
                ? "Berhasil merapikan judul {$updated} rekaman."
                : 'Semua judul rekaman terpilih sudah rapi.',
        );

        return back();
    }

    public static function normalizeRecordingTitle(string $raw): string
    {
        $title = trim($raw);
        if ($title === '') {
            return '';
        }

        // Preserve trailing timestamp suffix e.g. " - 02 Jan 2027 05:22 WITA"
        $suffix = '';
        if (preg_match('/\s*-\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\s+\d{2}[:.]\d{2}\s+WITA)$/u', $title, $m)) {
            $suffix = ' - ' . preg_replace('/\s+/u', ' ', trim($m[1]));
            $title = trim(substr($title, 0, -strlen($m[0])));
        }

        // Strip leading LIVE / ONAIR / ON AIR / SIARAN LANGSUNG tags (with or without delimiter)
        $prefixPattern = '/^(?:\[?\s*(?:live\s+streaming|live|on\s*air|siaran\s+langsung)\s*\]?)(?:\s*(?:\|\||[|\-:•—])+\s*|\s+)/iu';
        for ($i = 0; $i < 4; $i++) {
            $next = preg_replace($prefixPattern, '', $title) ?? $title;
            if ($next === $title) {
                break;
            }
            $title = $next;
        }

        // Strip standalone LIVE / ONAIR segments surrounded by pipes
        $title = preg_replace('/\s*\|\|\s*(?:live|on\s*air|siaran\s+langsung)\s*(?=\|\||$)/iu', '', $title) ?? $title;
        $title = preg_replace('/\s*\|\s*(?:live|on\s*air|siaran\s+langsung)\s*(?=\||$)/iu', '', $title) ?? $title;

        // Clean repeated delimiters and stray dashes touching pipes
        $title = preg_replace('/(?:\s*\|\|\s*){2,}/u', ' || ', $title) ?? $title;
        $title = preg_replace('/\s*\|\|\s*/u', ' || ', $title) ?? $title;
        $title = preg_replace('/(?<!\|)\s*\|\s*(?!\|)/u', ' | ', $title) ?? $title;
        $title = preg_replace('/\s*-\s*(\|\|?)/u', ' $1', $title) ?? $title;
        $title = preg_replace('/(\|\|?)\s*-\s*/u', '$1 ', $title) ?? $title;

        // Clean decorative "-hafidzahullah-" / "- HAFIZHAHULLAH -" / "-radhiyallahu anhu" dashes
        $title = preg_replace('/\s*-\s*(haf(?:idzah|izhah|idzhah)ullah|rahimahullah|radhiyallahu\s+anhu(?:ma|m)?)\s*-?(?=\s|\|\||\||$)/iu', ' $1 ', $title) ?? $title;

        // Collapse whitespace and trim stray edge punctuation
        $title = preg_replace('/\s+/u', ' ', $title) ?? $title;
        $title = trim($title, " \t\n\r\0\x0B|-:•—");

        // Convert overwhelmingly ALL-CAPS titles to clean Title Case
        preg_match_all('/[A-Za-z]/u', $title, $letters);
        $totalLetters = count($letters[0]);
        if ($totalLetters >= 8) {
            preg_match_all('/[A-Z]/u', $title, $upperLetters);
            if ((count($upperLetters[0]) / $totalLetters) > 0.75) {
                $acronyms = ['FM', 'AM', 'LC', 'LC.', 'WITA', 'WIB', 'WIT', 'II', 'III', 'IV', 'SWT', 'SAW'];
                $title = preg_replace_callback('/[A-Za-z\']+\.?/u', static function (array $wm) use ($acronyms) {
                    $word = $wm[0];
                    $upper = strtoupper($word);
                    if (in_array($upper, $acronyms, true)) {
                        return $upper;
                    }
                    $lower = strtolower($word);
                    // Capitalize start and after hyphen, keeping lowercase after apostrophe (e.g. Ma'had, Ta'ala)
                    return ucfirst($lower);
                }, $title) ?? $title;
            }
        }

        $title = preg_replace('/\s+/u', ' ', $title) ?? $title;
        $title = trim($title, " \t\n\r\0\x0B|-:•—");

        return $title . $suffix;
    }
}
