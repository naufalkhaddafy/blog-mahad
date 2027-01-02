<?php

namespace App\Http\Controllers;

use App\Http\Requests\ChannelRequest;
use App\Http\Resources\ChannelResource;
use App\Models\Channel;
use App\Support\ImageUploader;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ChannelController extends Controller
{
    public function index()
    {
        return Inertia('Channels/Index', [
            "channels" => ChannelResource::collection(Channel::all()),
        ]);
    }

    public function store(ChannelRequest $request)
    {
        $imagePath = $request->hasFile('image')
            ? ImageUploader::storeOptimized($request->file('image'), 'images/channel', $request->name, 800)
            : $request->image;

        $channel = Channel::create([
            'name' => $request->name,
            'description' => $request->description,
            'url' => $request->url,
            'status' => $request->status,
            'auto_record' => $request->boolean('auto_record', true),
            'image' => $imagePath,
        ]);

        \App\Models\ActivityLog::record('channel.create', 'Menambahkan channel: ' . $channel->name, 'Channel', $channel->id);
        flashMessage('Success', 'Berhasil Menambahkan Channel');

        return back();
    }

    public function update(ChannelRequest $request, Channel $channel)
    {
        $urlValidate = filter_var($request->image, FILTER_VALIDATE_URL) !== false;

        if (($request->hasFile('image') || $urlValidate) && !empty($channel->image) && Storage::disk('public')->exists($channel->image)) {
            Storage::disk('public')->delete($channel->image);
        }

        $imagePath = $request->hasFile('image')
            ? ImageUploader::storeOptimized($request->file('image'), 'images/channel', $request->name, 800)
            : ($urlValidate ? $request->image : $channel->image);

        $channel->update([
            'name' => $request->name,
            'description' => $request->description,
            'url' => $request->url,
            'status' => $request->status,
            'auto_record' => $request->has('auto_record') ? $request->boolean('auto_record') : (bool) $channel->auto_record,
            'image' => $imagePath,
        ]);

        flashMessage('Success', 'Berhasil Mengubah Channel');

        return back();
    }

    public function destroy(Channel $channel)
    {
        if (!empty($channel->image) && Storage::disk('public')->exists($channel->image)) {
            Storage::disk('public')->delete($channel->image);
        }
        $channel->delete();

        flashMessage('Success', "Berhasil menghapus channel radio");

        return back();
    }

    public function status(Request $request)
    {
        $channel = Channel::find($request->id);
        if ($channel) {
            $channel->update(['status' => $request->status]);
            \App\Models\ActivityLog::record(
                'channel.status',
                "Mengubah status channel {$channel->name} menjadi {$request->status}",
                'Channel',
                $channel->id,
            );
        }

        flashMessage('Success', "Berhasil mengubah Channel Radio");

        return back();
    }

    public function toggleAutoRecord(Channel $channel)
    {
        $channel->update(['auto_record' => ! $channel->auto_record]);

        \App\Models\ActivityLog::record(
            'channel.auto_record',
            ($channel->auto_record ? 'Mengaktifkan' : 'Menonaktifkan') . " auto-record channel {$channel->name}",
            'Channel',
            $channel->id,
        );

        flashMessage(
            'Success',
            'Auto-record ' . ($channel->auto_record ? 'diaktifkan' : 'dinonaktifkan') . " untuk {$channel->name}",
        );

        return back();
    }

    public function liveStream()
    {
        $dataChannel = Channel::whereNotIn('status', [\App\Enums\ChannelStatus::Unactive])->get();

        $includeStats = $dataChannel->map(function ($channel) {
            $keyName = \Illuminate\Support\Str::slug($channel->name);
            $keyRedisChannel = "shoutcast:channel:{$keyName}:last_data";
            $data = [];

            try {
                $cachedData = \Illuminate\Support\Facades\Redis::get($keyRedisChannel);
                $decoded = $cachedData ? json_decode($cachedData, true) : null;
                if (is_array($decoded)) {
                    $data = $decoded;
                }
            } catch (\Throwable $e) {
                $data = [];
            }

            $rawStatus = $data['status'] ?? $channel->status?->value ?? 'record';
            if (is_array($rawStatus)) {
                $channelStatus = (string) ($rawStatus['value'] ?? $channel->status?->value ?? 'record');
            } else {
                $channelStatus = (string) $rawStatus;
            }

            $streamStatus = isset($data['streamstatus']) ? (int) $data['streamstatus'] : null;
            $songTitle = $data['songtitle'] ?? null;
            $isOffline = is_string($songTitle) && \Illuminate\Support\Str::contains(\Illuminate\Support\Str::lower($songTitle), 'offline');

            return [
                'id' => $channel->id,
                'channel_name' => $channel->name,
                'channel_url' => $channel->url,
                'channel_image' => $channel->image,
                'channel_status' => $channelStatus,
                'auto_record' => (bool) $channel->auto_record,
                'streamstatus' => $streamStatus,
                'currentlisteners' => (int) ($data['currentlisteners'] ?? 0),
                'peaklisteners' => isset($data['peaklisteners']) ? (int) $data['peaklisteners'] : null,
                'servertitle' => $data['servertitle'] ?? null,
                'songtitle' => $songTitle,
                'is_offline' => $isOffline,
                'updated_at' => $data['updated_at'] ?? $channel->updated_at?->toIso8601String(),
            ];
        })->sort(function ($a, $b) {
            $rank = fn ($item) => ($item['channel_status'] === 'live' || $item['streamstatus'] === 1) ? 0 : ($item['is_offline'] ? 2 : 1);
            $rankCmp = $rank($a) <=> $rank($b);
            if ($rankCmp !== 0) {
                return $rankCmp;
            }
            $listenerCmp = $b['currentlisteners'] <=> $a['currentlisteners'];
            if ($listenerCmp !== 0) {
                return $listenerCmp;
            }
            return strcmp($a['channel_name'], $b['channel_name']);
        })->values();

        return Inertia::render('monitoring/live-stream', [
            'channels' => $includeStats,
        ]);
    }
}
