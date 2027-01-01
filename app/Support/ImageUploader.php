<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ImageUploader
{
    /**
     * Store an uploaded image with a collision-proof filename,
     * auto-resizing (max width 1600px) and converting to WebP via GD when possible.
     */
    public static function storeOptimized(
        UploadedFile $file,
        string $directory,
        string $titleSeed,
        int $maxWidth = 1600,
        int $quality = 82
    ): string {
        $baseSlug = str()->slug($titleSeed) ?: 'image';
        $unique = substr(str_replace('.', '', uniqid('', true)), -6);
        $ext = strtolower($file->getClientOriginalExtension());

        // Skip re-encoding animated GIFs or non-raster formats (e.g. SVG) or if GD WebP isn't available
        $canOptimize = in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)
            && extension_loaded('gd')
            && function_exists('imagewebp');

        if (! $canOptimize) {
            $fileName = "{$baseSlug}-{$unique}.{$ext}";
            return $file->storeAs($directory, $fileName, 'public');
        }

        $sourcePath = $file->getRealPath();
        $src = match ($ext) {
            'jpg', 'jpeg' => @imagecreatefromjpeg($sourcePath),
            'png' => @imagecreatefrompng($sourcePath),
            'webp' => @imagecreatefromwebp($sourcePath),
            default => false,
        };

        if (! $src) {
            $fileName = "{$baseSlug}-{$unique}.{$ext}";
            return $file->storeAs($directory, $fileName, 'public');
        }

        if (function_exists('imagepalettetotruecolor')) {
            @imagepalettetotruecolor($src);
        }

        $origW = imagesx($src);
        $origH = imagesy($src);
        $target = $src;

        if ($origW > $maxWidth && $origH > 0) {
            $newW = $maxWidth;
            $newH = (int) round(($origH / $origW) * $newW);
            $resized = imagecreatetruecolor($newW, $newH);
            if ($resized) {
                imagealphablending($resized, false);
                imagesavealpha($resized, true);
                $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
                imagefilledrectangle($resized, 0, 0, $newW, $newH, $transparent);
                imagecopyresampled($resized, $src, 0, 0, 0, 0, $newW, $newH, $origW, $origH);
                imagedestroy($src);
                $target = $resized;
            }
        } else {
            imagealphablending($target, false);
            imagesavealpha($target, true);
        }

        ob_start();
        $ok = @imagewebp($target, null, $quality);
        $webpBytes = ob_get_clean();
        imagedestroy($target);

        if (! $ok || empty($webpBytes)) {
            $fileName = "{$baseSlug}-{$unique}.{$ext}";
            return $file->storeAs($directory, $fileName, 'public');
        }

        $relativePath = trim($directory, '/') . "/{$baseSlug}-{$unique}.webp";
        Storage::disk('public')->put($relativePath, $webpBytes);

        return $relativePath;
    }
}
