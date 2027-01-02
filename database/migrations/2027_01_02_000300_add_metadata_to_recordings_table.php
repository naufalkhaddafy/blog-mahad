<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recordings', function (Blueprint $table) {
            if (! Schema::hasColumn('recordings', 'speaker')) {
                $table->string('speaker', 160)->nullable()->index()->after('title');
            }
            if (! Schema::hasColumn('recordings', 'kitab')) {
                $table->string('kitab', 180)->nullable()->index()->after('speaker');
            }
            if (! Schema::hasColumn('recordings', 'location')) {
                $table->string('location', 180)->nullable()->after('kitab');
            }
            if (! Schema::hasColumn('recordings', 'type')) {
                $table->string('type', 30)->default('rutin')->index()->after('location');
            }
            if (! Schema::hasColumn('recordings', 'recorded_at')) {
                $table->timestamp('recorded_at')->nullable()->index()->after('type');
            }
            if (! Schema::hasColumn('recordings', 'notes')) {
                $table->text('notes')->nullable()->after('recorded_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('recordings', function (Blueprint $table) {
            $cols = array_filter(
                ['speaker', 'kitab', 'location', 'type', 'recorded_at', 'notes'],
                fn (string $c) => Schema::hasColumn('recordings', $c),
            );
            if (! empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
