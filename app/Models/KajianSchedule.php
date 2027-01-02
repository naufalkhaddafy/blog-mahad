<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class KajianSchedule extends Model
{
    protected $fillable = [
        'title',
        'speaker',
        'kitab',
        'type',
        'day_of_week',
        'schedule_date',
        'start_time',
        'end_time',
        'location',
        'maps_url',
        'image',
        'notes',
        'is_active',
        'sort_order',
    ];

    protected $casts = [
        'schedule_date' => 'date:Y-m-d',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    protected $appends = ['image_url'];

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image) {
            return null;
        }
        if (preg_match('/^https?:\/\//i', $this->image)) {
            return $this->image;
        }
        return Storage::disk('public')->url($this->image);
    }

    /**
     * Top upcoming active schedules ordered in WITA:
     * 0 ongoing dauroh/spesial, 1 upcoming dauroh/spesial,
     * 2 ongoing rutin, 3 upcoming rutin, 4 past dauroh/spesial.
     * Caches raw paths (never resolved asset/Storage URLs).
     */
    public static function cachedTopUpcoming(int $limit = 5): array
    {
        $all = Cache::remember('home:schedules:v2', 300, function () {
            try {
                if (!Schema::hasTable('kajian_schedules')) {
                    return [];
                }

                $nowWita = Carbon::now('Asia/Makassar');
                $dayToIso = [
                    'Senin' => 1, 'Selasa' => 2, 'Rabu' => 3, 'Kamis' => 4,
                    'Jumat' => 5, 'Sabtu' => 6, 'Ahad' => 7, 'Minggu' => 7,
                ];

                $parseHM = static function (?string $value, int $fallbackH, int $fallbackM): array {
                    if ($value && preg_match('/(\d{1,2})[:.](\d{2})/', $value, $m)) {
                        return [min(23, max(0, (int) $m[1])), min(59, max(0, (int) $m[2]))];
                    }
                    return [$fallbackH, $fallbackM];
                };

                return self::query()
                    ->where('is_active', true)
                    ->get([
                        'id', 'title', 'speaker', 'kitab', 'type',
                        'day_of_week', 'schedule_date', 'start_time', 'end_time',
                        'location', 'maps_url', 'image', 'notes', 'sort_order',
                    ])
                    ->sortBy(static function ($s) use ($nowWita, $dayToIso, $parseHM) {
                        [$sh, $sm] = $parseHM($s->start_time, 18, 30);
                        $hasEnd = $s->end_time && preg_match('/\d{1,2}[:.]\d{2}/', $s->end_time);
                        [$eh, $em] = $hasEnd ? $parseHM($s->end_time, $sh + 1, $sm) : [$sh + 1, $sm + 30];

                        $isPriority = in_array($s->type, ['dauroh', 'spesial'], true);

                        if ($s->schedule_date) {
                            $dateStr = $s->schedule_date->format('Y-m-d');
                            $start = Carbon::createFromFormat('Y-m-d', $dateStr, 'Asia/Makassar')->setTime($sh, $sm, 0);
                            $end = Carbon::createFromFormat('Y-m-d', $dateStr, 'Asia/Makassar')->setTime($eh, $em, 0);
                            if ($end->lte($start)) {
                                $end = $start->copy()->addMinutes(90);
                            }
                        } else {
                            $targetIso = $dayToIso[$s->day_of_week ?? 'Ahad'] ?? 7;
                            $diff = ($targetIso - $nowWita->dayOfWeekIso + 7) % 7;
                            $startMins = $sh * 60 + $sm;
                            $endMins = $eh * 60 + $em;
                            $effEndMins = $endMins > $startMins ? $endMins : $startMins + 90;
                            $nowMins = $nowWita->hour * 60 + $nowWita->minute;
                            if ($diff === 0 && $nowMins >= $effEndMins) {
                                $diff = 7;
                            }
                            $start = $nowWita->copy()->startOfDay()->addDays($diff)->setTime($sh, $sm, 0);
                            $end = $nowWita->copy()->startOfDay()->addDays($diff)->setTime($eh, $em, 0);
                            if ($end->lte($start)) {
                                $end = $start->copy()->addMinutes(90);
                            }
                        }

                        $isPast = $end->lte($nowWita);
                        $isOngoing = $start->lte($nowWita) && $nowWita->lt($end);

                        if ($isPriority && $s->schedule_date) {
                            $rank = $isOngoing ? 0 : ($isPast ? 4 : 1);
                        } else {
                            $rank = $isOngoing ? 2 : 3;
                        }

                        $ts = $rank === 4 ? -$start->getTimestamp() : $start->getTimestamp();
                        return sprintf('%d_%012d_%06d', $rank, $ts + 10000000000, (int) $s->sort_order);
                    })
                    ->reject(static function ($s) use ($nowWita, $parseHM) {
                        if (! in_array($s->type, ['dauroh', 'spesial'], true) || ! $s->schedule_date) {
                            return false;
                        }
                        [$sh, $sm] = $parseHM($s->start_time, 18, 30);
                        $hasEnd = $s->end_time && preg_match('/\d{1,2}[:.]\d{2}/', $s->end_time);
                        [$eh, $em] = $hasEnd ? $parseHM($s->end_time, $sh + 1, $sm) : [$sh + 1, $sm + 30];
                        $dateStr = $s->schedule_date->format('Y-m-d');
                        $start = Carbon::createFromFormat('Y-m-d', $dateStr, 'Asia/Makassar')->setTime($sh, $sm, 0);
                        $end = Carbon::createFromFormat('Y-m-d', $dateStr, 'Asia/Makassar')->setTime($eh, $em, 0);
                        if ($end->lte($start)) {
                            $end = $start->copy()->addMinutes(90);
                        }
                        return $end->lte($nowWita);
                    })
                    ->take(5)
                    ->map(fn ($s) => [
                        'id' => $s->id,
                        'title' => $s->title,
                        'speaker' => $s->speaker,
                        'kitab' => $s->kitab,
                        'type' => $s->type,
                        'day_of_week' => $s->day_of_week,
                        'schedule_date' => $s->schedule_date?->format('Y-m-d'),
                        'start_time' => $s->start_time,
                        'end_time' => $s->end_time,
                        'location' => $s->location,
                        'maps_url' => $s->maps_url,
                        'image' => $s->image,
                        'notes' => $s->notes,
                    ])
                    ->values()
                    ->all();
            } catch (\Throwable $e) {
                return [];
            }
        });

        return array_slice($all, 0, $limit);
    }
}
