<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('channels', 'auto_record')) {
            Schema::table('channels', function (Blueprint $table) {
                $table->boolean('auto_record')->default(true)->after('status');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('channels', 'auto_record')) {
            Schema::table('channels', function (Blueprint $table) {
                $table->dropColumn('auto_record');
            });
        }
    }
};
