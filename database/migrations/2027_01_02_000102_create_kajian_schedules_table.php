<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kajian_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('speaker')->nullable();
            $table->string('kitab')->nullable();
            $table->string('type', 20)->default('rutin')->index(); // rutin | spesial
            $table->string('day_of_week', 20)->nullable(); // Senin..Ahad (untuk rutin)
            $table->date('schedule_date')->nullable()->index(); // untuk spesial
            $table->string('start_time', 10)->nullable(); // 18:30
            $table->string('end_time', 10)->nullable(); // 20:00
            $table->string('location')->nullable();
            $table->string('maps_url', 500)->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kajian_schedules');
    }
};
