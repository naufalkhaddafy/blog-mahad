<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recordings', function (Blueprint $table) {
            if (!Schema::hasColumn('recordings', 'play_count')) {
                $table->unsignedBigInteger('play_count')->default(0)->after('file_size');
            }
        });
    }

    public function down(): void
    {
        Schema::table('recordings', function (Blueprint $table) {
            if (Schema::hasColumn('recordings', 'play_count')) {
                $table->dropColumn('play_count');
            }
        });
    }
};
