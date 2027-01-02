<?php

use App\Http\Controllers\Settings\PasswordController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SiteSettingController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::middleware('auth')->group(function () {
    Route::redirect('settings', 'settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/password', [PasswordController::class, 'edit'])->name('password.edit');
    Route::put('settings/password', [PasswordController::class, 'update'])->name('password.update');

    Route::get('settings/appearance', function () {
        return Inertia::render('settings/appearance');
    })->name('appearance');

    Route::get('settings/site', [SiteSettingController::class, 'edit'])->name('settings.site');
    Route::put('settings/site', [SiteSettingController::class, 'update'])->name('settings.site.update');

    Route::middleware('role:super-admin')->group(function () {
        Route::put('settings/site/ai', [SiteSettingController::class, 'updateAi'])->name('settings.site.ai');
        Route::delete('settings/site/ai/key', [SiteSettingController::class, 'clearAiKey'])->name('settings.site.ai.clear');
        Route::post('settings/site/ai/test', [SiteSettingController::class, 'testAi'])->name('settings.site.ai.test');
        Route::put('settings/site/backup', [SiteSettingController::class, 'updateBackup'])->name('settings.site.backup');
    });
});
