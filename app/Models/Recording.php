<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Recording extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'is_published' => 'boolean',
        'recorded_at' => 'datetime',
        'duration' => 'integer',
        'file_size' => 'integer',
        'play_count' => 'integer',
    ];

    public function channel()
    {
        return $this->belongsTo(Channel::class);
    }
}
