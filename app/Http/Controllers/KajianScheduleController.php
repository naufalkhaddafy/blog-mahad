<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\KajianSchedule;
use App\Models\SiteSetting;
use App\Services\AiSummaryService;
use App\Support\ImageUploader;
use App\Support\PublicCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class KajianScheduleController extends Controller
{
    public function index()
    {
        $schedules = KajianSchedule::query()
            ->orderByDesc('is_active')
            ->orderBy('type')
            ->orderBy('sort_order')
            ->orderBy('schedule_date')
            ->orderBy('start_time')
            ->get();

        return Inertia::render('Schedules/Index', [
            'schedules' => $schedules,
            'aiReady' => SiteSetting::isAiReady(),
        ]);
    }

    public function publicIndex()
    {
        $todayWita = \Carbon\Carbon::today('Asia/Makassar')->toDateString();
        $schedules = KajianSchedule::query()
            ->where('is_active', true)
            ->orderByRaw(
                "CASE WHEN type IN ('dauroh', 'spesial') AND (schedule_date IS NULL OR schedule_date >= ?) THEN 0 WHEN type = 'rutin' THEN 1 ELSE 2 END",
                [$todayWita],
            )
            ->orderBy('sort_order')
            ->orderBy('schedule_date')
            ->orderBy('start_time')
            ->get([
                'id', 'title', 'speaker', 'kitab', 'type',
                'day_of_week', 'schedule_date', 'start_time', 'end_time',
                'location', 'maps_url', 'image', 'notes',
            ]);

        return Inertia::render('Blogs/Schedules/Index', [
            'schedules' => $schedules,
            'meta' => (object) [
                'title' => 'Jadwal Kajian & Dauroh - Kajian Islam Sangatta',
                'description' => 'Jadwal kajian rutin, kajian spesial, dan dauroh di Sangatta. Simpan langsung ke Google Calendar atau unduh pengingat kalender (.ics).',
                'url' => url()->current(),
                'image' => asset('assets/logo-kis-share-new.png'),
                'type' => 'website',
            ],
        ]);
    }

    public function downloadIcs(KajianSchedule $schedule)
    {
        abort_unless($schedule->is_active, 404);

        $dayMap = [
            'Ahad' => 0, 'Minggu' => 0,
            'Senin' => 1, 'Selasa' => 2, 'Rabu' => 3,
            'Kamis' => 4, 'Jumat' => 5, 'Sabtu' => 6,
        ];
        $rruleDayMap = [
            0 => 'SU', 1 => 'MO', 2 => 'TU', 3 => 'WE',
            4 => 'TH', 5 => 'FR', 6 => 'SA',
        ];

        $tz = 'Asia/Makassar';
        $parseTime = function (?string $t, int $fh, int $fm): array {
            if ($t && preg_match('/(\d{1,2})[:.](\d{2})/', $t, $m)) {
                return [min(23, max(0, (int) $m[1])), min(59, max(0, (int) $m[2]))];
            }
            return [$fh, $fm];
        };

        [$sh, $sm] = $parseTime($schedule->start_time, 18, 30);
        if ($schedule->end_time && preg_match('/\d{1,2}[:.]\d{2}/', $schedule->end_time)) {
            [$eh, $em] = $parseTime($schedule->end_time, $sh + 1, $sm);
        } else {
            $eh = null;
            $em = null;
        }

        if ($schedule->schedule_date) {
            $startLocal = \Carbon\Carbon::parse($schedule->schedule_date->format('Y-m-d'), $tz)->setTime($sh, $sm, 0);
        } else {
            $nowLocal = now($tz);
            $targetDow = $dayMap[$schedule->day_of_week ?? 'Ahad'] ?? 0;
            $diff = ($targetDow - $nowLocal->dayOfWeek + 7) % 7;
            $candidate = $nowLocal->copy()->addDays($diff)->setTime($sh, $sm, 0);
            if ($candidate->lessThanOrEqualTo($nowLocal)) {
                $candidate->addWeek();
            }
            $startLocal = $candidate;
        }

        if ($eh !== null && $em !== null) {
            $endLocal = $startLocal->copy()->setTime($eh, $em, 0);
            if ($endLocal->lessThanOrEqualTo($startLocal)) {
                $endLocal = $startLocal->copy()->addMinutes(90);
            }
        } else {
            $endLocal = $startLocal->copy()->addMinutes(90);
        }

        $escapeIcs = fn (string $v) => str_replace(
            ["\\", ";", ",", "\r\n", "\n", "\r"],
            ["\\\\", "\\;", "\\,", "\\n", "\\n", "\\n"],
            $v
        );

        $descParts = array_filter([
            $schedule->speaker ? 'Pemateri: ' . $schedule->speaker : null,
            $schedule->kitab ? 'Kitab: ' . $schedule->kitab : null,
            $schedule->notes ?: null,
            $schedule->maps_url ? 'Maps: ' . $schedule->maps_url : null,
            'Info: ' . url('/jadwal-kajian'),
        ]);

        $dtStamp = now('UTC')->format('Ymd\THis\Z');
        $lastMod = ($schedule->updated_at ?? now())->copy()->utc()->format('Ymd\THis\Z');
        $sequence = max(0, (int) ($schedule->updated_at?->getTimestamp() ?? 0) - 1700000000);
        $dtStart = $startLocal->copy()->utc()->format('Ymd\THis\Z');
        $dtEnd = $endLocal->copy()->utc()->format('Ymd\THis\Z');
        $uid = "kajian-{$schedule->id}@kajianislamsangatta.com";

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Kajian Islam Sangatta//Jadwal Kajian//ID',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            "UID:{$uid}",
            "DTSTAMP:{$dtStamp}",
            "LAST-MODIFIED:{$lastMod}",
            "SEQUENCE:{$sequence}",
            "DTSTART:{$dtStart}",
            "DTEND:{$dtEnd}",
            'SUMMARY:' . $escapeIcs($schedule->title),
            'DESCRIPTION:' . $escapeIcs(implode("\n", $descParts)),
            'LOCATION:' . $escapeIcs((string) ($schedule->location ?? '')),
        ];

        if ($schedule->type === 'rutin') {
            $byDay = $rruleDayMap[$startLocal->dayOfWeek] ?? 'SU';
            $lines[] = "RRULE:FREQ=WEEKLY;BYDAY={$byDay}";
        }

        $lines = array_merge($lines, [
            'STATUS:CONFIRMED',
            'BEGIN:VALARM',
            'TRIGGER:-PT30M',
            'ACTION:DISPLAY',
            'DESCRIPTION:' . $escapeIcs('Pengingat: ' . $schedule->title . ' dimulai 30 menit lagi'),
            'END:VALARM',
            'END:VEVENT',
            'END:VCALENDAR',
        ]);

        $slug = \Illuminate\Support\Str::slug($schedule->title) ?: 'jadwal-kajian';
        $icsBody = implode("\r\n", $lines) . "\r\n";

        return response($icsBody, 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="' . $slug . '.ics"',
        ]);
    }

    /**
     * Public subscribable RFC 5545 calendar feed containing all active schedules.
     */
    public function downloadAllIcs()
    {
        $dayMap = [
            'Ahad' => 0, 'Minggu' => 0,
            'Senin' => 1, 'Selasa' => 2, 'Rabu' => 3,
            'Kamis' => 4, 'Jumat' => 5, 'Sabtu' => 6,
        ];
        $rruleDayMap = [
            0 => 'SU', 1 => 'MO', 2 => 'TU', 3 => 'WE',
            4 => 'TH', 5 => 'FR', 6 => 'SA',
        ];
        $tz = 'Asia/Makassar';
        $parseTime = function (?string $t, int $fh, int $fm): array {
            if ($t && preg_match('/(\d{1,2})[:.](\d{2})/', $t, $m)) {
                return [min(23, max(0, (int) $m[1])), min(59, max(0, (int) $m[2]))];
            }
            return [$fh, $fm];
        };
        $escapeIcs = fn (string $v) => str_replace(
            ["\\", ";", ",", "\r\n", "\n", "\r"],
            ["\\\\", "\\;", "\\,", "\\n", "\\n", "\\n"],
            $v
        );

        $schedules = KajianSchedule::query()
            ->where('is_active', true)
            ->orderBy('type')
            ->orderBy('sort_order')
            ->orderBy('schedule_date')
            ->orderBy('start_time')
            ->get();

        $dtStamp = now('UTC')->format('Ymd\THis\Z');
        $nowLocal = now($tz);

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Kajian Islam Sangatta//Jadwal Kajian Feed//ID',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:Jadwal Kajian Islam Sangatta',
            'X-WR-TIMEZONE:Asia/Makassar',
            'X-WR-CALDESC:Jadwal kajian rutin, spesial, dan dauroh di Kota Sangatta (WITA).',
            'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
            'X-PUBLISHED-TTL:PT6H',
        ];

        foreach ($schedules as $schedule) {
            [$sh, $sm] = $parseTime($schedule->start_time, 18, 30);
            $hasEnd = $schedule->end_time && preg_match('/\d{1,2}[:.]\d{2}/', $schedule->end_time);
            [$eh, $em] = $hasEnd ? $parseTime($schedule->end_time, $sh + 1, $sm) : [null, null];

            if ($schedule->schedule_date) {
                $startLocal = \Carbon\Carbon::createFromFormat('Y-m-d', $schedule->schedule_date->format('Y-m-d'), $tz)->setTime($sh, $sm, 0);
            } else {
                $targetDow = $dayMap[$schedule->day_of_week ?? 'Ahad'] ?? 0;
                $diff = ($targetDow - $nowLocal->dayOfWeek + 7) % 7;
                $candidate = $nowLocal->copy()->addDays($diff)->setTime($sh, $sm, 0);
                if ($candidate->lessThanOrEqualTo($nowLocal)) {
                    $candidate->addWeek();
                }
                $startLocal = $candidate;
            }

            if ($eh !== null && $em !== null) {
                $endLocal = $startLocal->copy()->setTime($eh, $em, 0);
                if ($endLocal->lessThanOrEqualTo($startLocal)) {
                    $endLocal = $startLocal->copy()->addMinutes(90);
                }
            } else {
                $endLocal = $startLocal->copy()->addMinutes(90);
            }

            // Skip past one-off events from the subscribable feed
            if ($schedule->schedule_date && $schedule->type !== 'rutin' && $endLocal->lessThanOrEqualTo($nowLocal)) {
                continue;
            }

            $descParts = array_filter([
                $schedule->speaker ? 'Pemateri: ' . $schedule->speaker : null,
                $schedule->kitab ? 'Kitab: ' . $schedule->kitab : null,
                $schedule->notes ?: null,
                $schedule->maps_url ? 'Maps: ' . $schedule->maps_url : null,
                'Info: ' . url('/jadwal-kajian'),
            ]);

            $lastMod = ($schedule->updated_at ?? now())->copy()->utc()->format('Ymd\THis\Z');
            $sequence = max(0, (int) ($schedule->updated_at?->getTimestamp() ?? 0) - 1700000000);

            $lines[] = 'BEGIN:VEVENT';
            $lines[] = "UID:kajian-{$schedule->id}@kajianislamsangatta.com";
            $lines[] = "DTSTAMP:{$dtStamp}";
            $lines[] = "LAST-MODIFIED:{$lastMod}";
            $lines[] = "SEQUENCE:{$sequence}";
            $lines[] = 'DTSTART:' . $startLocal->copy()->utc()->format('Ymd\THis\Z');
            $lines[] = 'DTEND:' . $endLocal->copy()->utc()->format('Ymd\THis\Z');
            $lines[] = 'SUMMARY:' . $escapeIcs($schedule->title);
            $lines[] = 'DESCRIPTION:' . $escapeIcs(implode("\n", $descParts));
            $lines[] = 'LOCATION:' . $escapeIcs((string) ($schedule->location ?? ''));

            if ($schedule->type === 'rutin') {
                $byDay = $rruleDayMap[$startLocal->dayOfWeek] ?? 'SU';
                $lines[] = "RRULE:FREQ=WEEKLY;BYDAY={$byDay}";
            }

            $lines[] = 'STATUS:CONFIRMED';
            $lines[] = 'BEGIN:VALARM';
            $lines[] = 'TRIGGER:-PT30M';
            $lines[] = 'ACTION:DISPLAY';
            $lines[] = 'DESCRIPTION:' . $escapeIcs('Pengingat: ' . $schedule->title . ' dimulai 30 menit lagi');
            $lines[] = 'END:VALARM';
            $lines[] = 'END:VEVENT';
        }

        $lines[] = 'END:VCALENDAR';
        $icsBody = implode("\r\n", $lines) . "\r\n";

        return response($icsBody, 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'inline; filename="jadwal-kajian-sangatta.ics"',
            'Cache-Control' => 'public, max-age=1800',
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validateSchedule($request);

        if ($request->hasFile('image')) {
            $validated['image'] = ImageUploader::storeOptimized($request->file('image'), 'images/schedules', $validated['title']);
        }

        $schedule = KajianSchedule::create($validated);

        PublicCache::flush();
        ActivityLog::record(
            'schedule.create',
            'Menambahkan jadwal kajian: ' . $schedule->title,
            'KajianSchedule',
            $schedule->id,
        );

        flashMessage('Success', 'Jadwal kajian berhasil ditambahkan');

        return back();
    }

    public function update(Request $request, KajianSchedule $schedule)
    {
        $validated = $this->validateSchedule($request);

        if ($request->boolean('remove_image') && $schedule->image) {
            if (Storage::disk('public')->exists($schedule->image)) {
                Storage::disk('public')->delete($schedule->image);
            }
            $validated['image'] = null;
        }

        if ($request->hasFile('image')) {
            if ($schedule->image && Storage::disk('public')->exists($schedule->image)) {
                Storage::disk('public')->delete($schedule->image);
            }
            $validated['image'] = ImageUploader::storeOptimized($request->file('image'), 'images/schedules', $validated['title']);
        }

        $schedule->update($validated);

        PublicCache::flush();
        ActivityLog::record(
            'schedule.update',
            'Memperbarui jadwal kajian: ' . $schedule->title,
            'KajianSchedule',
            $schedule->id,
        );

        flashMessage('Success', 'Jadwal kajian berhasil diperbarui');

        return back();
    }

    public function toggle(KajianSchedule $schedule)
    {
        $schedule->update(['is_active' => !$schedule->is_active]);

        PublicCache::flush();
        ActivityLog::record(
            'schedule.toggle',
            ($schedule->is_active ? 'Mengaktifkan' : 'Menonaktifkan') . ' jadwal kajian: ' . $schedule->title,
            'KajianSchedule',
            $schedule->id,
        );

        return back();
    }

    public function destroy(KajianSchedule $schedule)
    {
        $title = $schedule->title;
        $id = $schedule->id;
        if ($schedule->image && Storage::disk('public')->exists($schedule->image)) {
            Storage::disk('public')->delete($schedule->image);
        }
        $schedule->delete();

        PublicCache::flush();
        ActivityLog::record(
            'schedule.delete',
            'Menghapus jadwal kajian: ' . $title,
            'KajianSchedule',
            $id,
        );

        flashMessage('Success', 'Jadwal kajian berhasil dihapus');

        return back();
    }

    public function parseWithAi(Request $request, AiSummaryService $ai): JsonResponse
    {
        $request->validate([
            'raw_text' => 'required|string|min:5|max:8000',
        ]);

        try {
            $parsed = $ai->parseScheduleText((string) $request->input('raw_text'));
            ActivityLog::record('schedule.ai_parse', 'Ekstrak jadwal kajian menggunakan AI', 'KajianSchedule');
            return response()->json(['ok' => true, 'data' => $parsed]);
        } catch (\Throwable $e) {
            return response()->json(['ok' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function summaryWithAi(AiSummaryService $ai): JsonResponse
    {
        try {
            $active = KajianSchedule::query()
                ->where('is_active', true)
                ->orderBy('type')
                ->orderBy('sort_order')
                ->orderBy('schedule_date')
                ->orderBy('start_time')
                ->get();

            $summary = $ai->summarizeSchedules($active);
            ActivityLog::record('schedule.ai_summary', 'Membuat ringkasan jadwal kajian dengan AI', 'KajianSchedule');
            return response()->json(['ok' => true, 'summary' => $summary]);
        } catch (\Throwable $e) {
            return response()->json(['ok' => false, 'message' => $e->getMessage()], 422);
        }
    }

    private function validateSchedule(Request $request): array
    {
        $data = $request->validate([
            'title' => 'required|string|max:160',
            'speaker' => 'nullable|string|max:120',
            'kitab' => 'nullable|string|max:160',
            'type' => 'required|in:rutin,spesial,dauroh',
            'day_of_week' => 'nullable|string|max:20',
            'schedule_date' => 'nullable|date',
            'start_time' => 'nullable|string|max:10',
            'end_time' => 'nullable|string|max:10',
            'location' => 'nullable|string|max:180',
            'maps_url' => 'nullable|url|max:500',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:10240',
            'notes' => 'nullable|string|max:1000',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0|max:9999',
        ]);

        $data['is_active'] = $request->boolean('is_active', true);
        $data['sort_order'] = (int) ($data['sort_order'] ?? 0);

        return $data;
    }
}
