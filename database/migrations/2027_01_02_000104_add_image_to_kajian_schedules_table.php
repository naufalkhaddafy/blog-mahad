<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kajian_schedules', function (Blueprint $table) {
            if (!Schema::hasColumn('kajian_schedules', 'image')) {
                $table->string('image')->nullable()->after('maps_url');
            }
        });
    }

    public function down(): void
    {
        Schema::table('kajian_schedules', function (Blueprint $table) {
            if (Schema::hasColumn('kajian_schedules', 'image')) {
                $table->dropColumn('image');
            }
        });
    }
};
