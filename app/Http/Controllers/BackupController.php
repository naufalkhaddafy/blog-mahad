<?php

namespace App\Http\Controllers;

use App\Jobs\CreateBackupJob;
use App\Models\ActivityLog;
use App\Support\PublicCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use ZipArchive;

class BackupController extends Controller
{
    public function index()
    {
        return Inertia::render('Backup/Index', [
            'backups' => $this->getBackupList(),
            'activeJob' => Cache::get(CreateBackupJob::STATUS_CACHE_KEY),
        ]);
    }

    public function status(): JsonResponse
    {
        return response()->json([
            'job' => Cache::get(CreateBackupJob::STATUS_CACHE_KEY),
        ]);
    }

    /**
     * Queue a compressed .tar.gz backup so the admin can leave the page immediately.
     */
    public function createBackup(Request $request)
    {
        $existing = Cache::get(CreateBackupJob::STATUS_CACHE_KEY);
        if (
            is_array($existing)
            && in_array($existing['status'] ?? '', ['queued', 'running'], true)
        ) {
            $startedAt = isset($existing['started_at']) ? strtotime($existing['started_at']) : 0;
            if ($startedAt > 0 && (time() - $startedAt) < 1200) {
                flashMessage('Info', 'Backup sedang berjalan di latar belakang.');
                return back();
            }
        }

        $includeRecordings = $request->boolean('include_recordings', false);

        Cache::put(CreateBackupJob::STATUS_CACHE_KEY, [
            'status' => 'queued',
            'step' => 'Menunggu worker antrean...',
            'include_recordings' => $includeRecordings,
            'started_at' => now()->toIso8601String(),
            'finished_at' => null,
            'file_name' => null,
            'size_bytes' => 0,
            'error' => null,
            'requested_by' => Auth::id(),
        ], 3600);

        CreateBackupJob::dispatch($includeRecordings, Auth::id());

        flashMessage('Success', 'Backup dimulai di latar belakang. Anda bebas berpindah halaman.');

        return back();
    }

    /**
     * Build the compressed .tar.gz backup archive (called from CreateBackupJob).
     *
     * @param  (callable(string): void)|null  $onProgress
     * @return array{ok: bool, file_name: string|null, size_bytes: int, error: string}
     */
    public function buildTarBackup(bool $includeRecordings = false, ?callable $onProgress = null): array
    {
        $timestamp = now()->format('Y-m-d_H-i-s');
        $baseName = "backup_{$timestamp}";
        $fileName = "{$baseName}.tar.gz";
        $backupsDir = storage_path('app/private/backups');
        $stageDir = storage_path("app/private/temp/{$baseName}_" . Str::random(6));
        $archivePath = "{$backupsDir}/{$fileName}";

        File::ensureDirectoryExists($backupsDir);
        File::ensureDirectoryExists($stageDir);

        $results = [
            'database' => false,
            'images' => false,
            'database_size' => 0,
        ];

        try {
            if ($onProgress) {
                $onProgress('Membuat dump database...');
            }

            // 1. Dump database into staging directory
            $dbName = (string) config('database.connections.mysql.database');
            $dbUser = (string) config('database.connections.mysql.username');
            $dbPass = (string) config('database.connections.mysql.password');
            $dbHost = (string) config('database.connections.mysql.host');
            $dbPort = (string) config('database.connections.mysql.port', 3306);

            $dumpBin = $this->findBinary(['mariadb-dump', 'mysqldump']);
            $sqlFile = "{$stageDir}/database.sql";

            if ($dumpBin !== null) {
                $cmd = sprintf(
                    '%s --skip-ssl --single-transaction --host=%s --port=%s --user=%s --password=%s %s > %s 2>/dev/null',
                    escapeshellcmd($dumpBin),
                    escapeshellarg($dbHost),
                    escapeshellarg($dbPort),
                    escapeshellarg($dbUser),
                    escapeshellarg($dbPass),
                    escapeshellarg($dbName),
                    escapeshellarg($sqlFile)
                );

                $output = [];
                exec($cmd, $output, $returnVar);

                if ($returnVar === 0 && is_file($sqlFile) && filesize($sqlFile) > 0) {
                    $results['database'] = true;
                    $results['database_size'] = (int) filesize($sqlFile);
                } else {
                    Log::error('Database backup failed', ['return' => $returnVar, 'output' => $output]);
                }
            }

            // 2. Build compressed tar.gz archive from staging + storage/app/public
            $publicPath = storage_path('app/public');
            if (is_dir($publicPath)) {
                $results['images'] = true;
            }

            if (!$results['database'] && !$results['images']) {
                return ['ok' => false, 'file_name' => null, 'size_bytes' => 0, 'error' => 'Database & storage tidak tersedia.'];
            }

            if ($onProgress) {
                $onProgress($includeRecordings ? 'Mengompres database, media & audio ke .tar.gz...' : 'Mengompres database & media ke .tar.gz...');
            }

            $metadata = [
                'created_at' => now()->toIso8601String(),
                'format' => 'tar.gz',
                'database' => $results['database'],
                'database_size' => $results['database_size'],
                'images' => $results['images'],
                'include_recordings' => $includeRecordings,
                'db_name' => $dbName,
                'app_version' => config('app.version', 'dev'),
            ];

            file_put_contents(
                "{$stageDir}/metadata.json",
                json_encode($metadata, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
            );

            $tarArgs = [
                'tar',
                '-czf', escapeshellarg($archivePath),
                '-C', escapeshellarg($stageDir),
                'metadata.json',
            ];

            if ($results['database']) {
                $tarArgs[] = 'database.sql';
            }

            if ($results['images']) {
                $storageAppDir = dirname($publicPath);
                if (!$includeRecordings) {
                    $tarArgs[] = '--exclude=' . escapeshellarg('public/recordings');
                }
                $tarArgs[] = '-C';
                $tarArgs[] = escapeshellarg($storageAppDir);
                $tarArgs[] = 'public';
            }

            $tarCmd = implode(' ', $tarArgs) . ' 2>&1';
            $tarOutput = [];
            exec($tarCmd, $tarOutput, $tarReturn);

            if ($tarReturn !== 0 || !is_file($archivePath) || filesize($archivePath) === 0) {
                @unlink($archivePath);
                Log::error('tar.gz backup failed', ['return' => $tarReturn, 'output' => $tarOutput]);
                return [
                    'ok' => false,
                    'file_name' => null,
                    'size_bytes' => 0,
                    'error' => 'Gagal mengompres backup ke tar.gz: ' . implode(' ', $tarOutput),
                ];
            }

            return [
                'ok' => true,
                'file_name' => $fileName,
                'size_bytes' => (int) filesize($archivePath),
                'error' => '',
            ];
        } catch (\Throwable $e) {
            @unlink($archivePath);
            Log::error('Backup error: ' . $e->getMessage());
            return ['ok' => false, 'file_name' => null, 'size_bytes' => 0, 'error' => $e->getMessage()];
        } finally {
            File::deleteDirectory($stageDir);
        }
    }

    /**
     * Download a backup archive (.tar.gz) or legacy folder file.
     */
    public function download(string $folder, string $type)
    {
        $safeName = $this->sanitizeBackupName($folder);
        if ($safeName === null) {
            abort(404);
        }

        $backupsDir = storage_path('app/private/backups');

        if ($type === 'archive') {
            $fileName = str_ends_with($safeName, '.tar.gz') ? $safeName : "{$safeName}.tar.gz";
            $filePath = "{$backupsDir}/{$fileName}";
            if (!is_file($filePath)) {
                abort(404);
            }
            ActivityLog::record('backup.download', "Mengunduh arsip backup: {$fileName}", 'Backup');
            return response()->download($filePath, $fileName);
        }

        $allowedTypes = ['database' => 'database.sql', 'images' => 'images.zip'];
        if (!isset($allowedTypes[$type])) {
            abort(404);
        }

        $filePath = "{$backupsDir}/{$safeName}/{$allowedTypes[$type]}";
        if (!is_file($filePath)) {
            abort(404);
        }

        ActivityLog::record('backup.download', "Mengunduh backup legacy: {$safeName}_{$allowedTypes[$type]}", 'Backup');
        return response()->download($filePath, "{$safeName}_{$allowedTypes[$type]}");
    }

    /**
     * Restore database and/or media from an uploaded .tar.gz / .tgz / .tar backup archive.
     */
    public function restoreArchive(Request $request)
    {
        $request->validate([
            'archive_file' => 'required|file|max:512000', // max 500MB
        ]);

        $file = $request->file('archive_file');
        $ext = strtolower($file->getClientOriginalName());
        if (!str_ends_with($ext, '.tar.gz') && !str_ends_with($ext, '.tgz') && !str_ends_with($ext, '.tar')) {
            return back()->withErrors(['archive_file' => 'File harus berformat .tar.gz, .tgz, atau .tar.']);
        }

        $tempArchive = storage_path('app/private/temp/upload_' . time() . '_' . Str::random(6) . (str_ends_with($ext, '.tar') ? '.tar' : '.tar.gz'));
        File::ensureDirectoryExists(dirname($tempArchive));
        $file->move(dirname($tempArchive), basename($tempArchive));

        try {
            $result = $this->restoreFromTarPath($tempArchive, $file->getClientOriginalName());
            if ($result['ok']) {
                flashMessage('Success', $result['message']);
                return back()->with('success', $result['message']);
            }
            flashMessage('Error', $result['message']);
            return back()->with('error', $result['message']);
        } finally {
            @unlink($tempArchive);
        }
    }

    /**
     * Restore directly from an existing backup archive stored on the server.
     */
    public function restoreExisting(string $folder)
    {
        $safeName = $this->sanitizeBackupName($folder);
        if ($safeName === null) {
            return back()->with('error', 'Nama backup tidak valid.');
        }

        $fileName = str_ends_with($safeName, '.tar.gz') ? $safeName : "{$safeName}.tar.gz";
        $archivePath = storage_path("app/private/backups/{$fileName}");

        if (!is_file($archivePath)) {
            return back()->with('error', 'Arsip backup .tar.gz tidak ditemukan.');
        }

        $result = $this->restoreFromTarPath($archivePath, $fileName);
        if ($result['ok']) {
            flashMessage('Success', $result['message']);
            return back()->with('success', $result['message']);
        }

        flashMessage('Error', $result['message']);
        return back()->with('error', $result['message']);
    }

    /**
     * Restore database from uploaded SQL file (legacy support).
     */
    public function restoreDatabase(Request $request)
    {
        $request->validate([
            'sql_file' => 'required|file|max:512000',
        ]);

        $tempPath = $request->file('sql_file')->storeAs('temp', 'restore_' . time() . '.sql', 'local');
        $sqlFilePath = storage_path("app/private/{$tempPath}");

        try {
            $res = $this->importSqlFile($sqlFilePath);
            if ($res['ok']) {
                PublicCache::flush();
                ActivityLog::record('backup.restore_db', 'Restore database dari file SQL upload', 'Backup');
                flashMessage('Success', 'Database berhasil di-restore!');
                return back()->with('success', 'Database berhasil di-restore!');
            }
            flashMessage('Error', $res['error']);
            return back()->with('error', $res['error']);
        } finally {
            Storage::delete($tempPath);
        }
    }

    /**
     * Restore images from uploaded ZIP or tar.gz archive (legacy support).
     */
    public function restoreImages(Request $request)
    {
        $request->validate([
            'zip_file' => 'required|file|max:512000',
        ]);

        $file = $request->file('zip_file');
        $origName = strtolower($file->getClientOriginalName());

        if (str_ends_with($origName, '.tar.gz') || str_ends_with($origName, '.tgz') || str_ends_with($origName, '.tar')) {
            return $this->restoreArchive(new Request([], [], ['archive_file' => $file]));
        }

        $tempPath = $file->storeAs('temp', 'restore_images_' . time() . '.zip', 'local');
        $zipFilePath = storage_path("app/private/{$tempPath}");

        try {
            $zip = new ZipArchive();
            if ($zip->open($zipFilePath) === true) {
                $zip->extractTo(storage_path('app'));
                $zip->close();
                PublicCache::flush();
                ActivityLog::record('backup.restore_images', 'Restore media dari file ZIP upload', 'Backup');
                flashMessage('Success', 'Images berhasil di-restore!');
                return back()->with('success', 'Images berhasil di-restore!');
            }

            return back()->with('error', 'Gagal membuka file ZIP.');
        } catch (\Throwable $e) {
            return back()->with('error', 'Restore images gagal: ' . $e->getMessage());
        } finally {
            Storage::delete($tempPath);
        }
    }

    /**
     * Delete a backup archive (.tar.gz) or legacy backup folder.
     */
    public function delete(string $folder)
    {
        $safeName = $this->sanitizeBackupName($folder);
        if ($safeName === null) {
            return back()->with('error', 'Nama backup tidak valid.');
        }

        $backupsDir = storage_path('app/private/backups');
        $archivePath = str_ends_with($safeName, '.tar.gz')
            ? "{$backupsDir}/{$safeName}"
            : "{$backupsDir}/{$safeName}.tar.gz";
        $legacyDir = "{$backupsDir}/{$safeName}";

        if (is_file($archivePath)) {
            @unlink($archivePath);
            ActivityLog::record('backup.delete', "Menghapus arsip backup: " . basename($archivePath), 'Backup');
            flashMessage('Success', 'Backup berhasil dihapus!');
            return back()->with('success', 'Backup berhasil dihapus!');
        }

        if (is_dir($legacyDir)) {
            File::deleteDirectory($legacyDir);
            ActivityLog::record('backup.delete', "Menghapus folder backup legacy: {$safeName}", 'Backup');
            flashMessage('Success', 'Backup berhasil dihapus!');
            return back()->with('success', 'Backup berhasil dihapus!');
        }

        return back()->with('error', 'Backup tidak ditemukan.');
    }

    /**
     * Safely validate, extract, and restore database + public media from a tar(.gz) archive.
     *
     * @return array{ok: bool, message: string}
     */
    private function restoreFromTarPath(string $archivePath, string $displayName): array
    {
        $extractDir = storage_path('app/private/temp/extract_' . time() . '_' . Str::random(6));
        File::ensureDirectoryExists($extractDir);

        try {
            $flag = str_ends_with(strtolower($archivePath), '.tar') ? '-tf' : '-tzf';
            $extractFlag = str_ends_with(strtolower($archivePath), '.tar') ? '-xf' : '-xzf';

            // 1. Validate archive contents against path traversal / absolute paths
            $entries = [];
            exec("tar {$flag} " . escapeshellarg($archivePath) . ' 2>&1', $entries, $listReturn);
            if ($listReturn !== 0) {
                return ['ok' => false, 'message' => 'Arsip tar.gz rusak atau tidak dapat dibaca.'];
            }

            foreach ($entries as $entry) {
                $clean = str_replace('\\', '/', $entry);
                if (str_starts_with($clean, '/') || preg_match('#(^|/)\.\.(/|$)#', $clean)) {
                    return ['ok' => false, 'message' => 'Arsip ditolak: berisi path tidak aman.'];
                }
            }

            // 2. Extract into isolated temp directory
            $extractOut = [];
            exec("tar {$extractFlag} " . escapeshellarg($archivePath) . ' -C ' . escapeshellarg($extractDir) . ' 2>&1', $extractOut, $extReturn);
            if ($extReturn !== 0) {
                return ['ok' => false, 'message' => 'Gagal mengekstrak arsip: ' . implode(' ', $extractOut)];
            }

            $restoredParts = [];

            // 3. Restore database.sql if present
            $sqlFile = "{$extractDir}/database.sql";
            if (is_file($sqlFile) && filesize($sqlFile) > 0) {
                $dbRes = $this->importSqlFile($sqlFile);
                if (!$dbRes['ok']) {
                    return ['ok' => false, 'message' => $dbRes['error']];
                }
                $restoredParts[] = 'database';
            }

            // 4. Restore public/ media files if present (non-destructive merge overwrite)
            $publicSrc = "{$extractDir}/public";
            if (is_dir($publicSrc)) {
                $publicDest = storage_path('app/public');
                File::ensureDirectoryExists($publicDest);
                File::copyDirectory($publicSrc, $publicDest);
                $restoredParts[] = 'media';
            }

            if (empty($restoredParts)) {
                return ['ok' => false, 'message' => 'Arsip tidak berisi database.sql maupun folder public/.'];
            }

            PublicCache::flush();
            $summary = implode(' & ', $restoredParts);
            ActivityLog::record('backup.restore_archive', "Restore ({$summary}) dari arsip {$displayName}", 'Backup');

            return ['ok' => true, 'message' => "Restore berhasil ({$summary}) dari {$displayName}!"];
        } catch (\Throwable $e) {
            Log::error('Restore archive failed: ' . $e->getMessage());
            return ['ok' => false, 'message' => 'Restore gagal: ' . $e->getMessage()];
        } finally {
            File::deleteDirectory($extractDir);
        }
    }

    /**
     * @return array{ok: bool, error: string}
     */
    private function importSqlFile(string $sqlFilePath): array
    {
        $clientBin = $this->findBinary(['mariadb', 'mysql']);
        if ($clientBin === null) {
            return ['ok' => false, 'error' => 'Binary mariadb/mysql tidak ditemukan di container.'];
        }

        $dbName = (string) config('database.connections.mysql.database');
        $dbUser = (string) config('database.connections.mysql.username');
        $dbPass = (string) config('database.connections.mysql.password');
        $dbHost = (string) config('database.connections.mysql.host');
        $dbPort = (string) config('database.connections.mysql.port', 3306);

        $command = sprintf(
            '%s --skip-ssl --host=%s --port=%s --user=%s --password=%s %s < %s 2>&1',
            escapeshellcmd($clientBin),
            escapeshellarg($dbHost),
            escapeshellarg($dbPort),
            escapeshellarg($dbUser),
            escapeshellarg($dbPass),
            escapeshellarg($dbName),
            escapeshellarg($sqlFilePath)
        );

        $output = [];
        exec($command, $output, $returnVar);

        if ($returnVar === 0) {
            return ['ok' => true, 'error' => ''];
        }

        return ['ok' => false, 'error' => 'Restore database gagal: ' . implode("\n", $output)];
    }

    /**
     * List both new .tar.gz archives and legacy backup folders.
     */
    private function getBackupList(): array
    {
        $backupsPath = storage_path('app/private/backups');
        if (!is_dir($backupsPath)) {
            return [];
        }

        $backups = [];

        // New compressed .tar.gz archives
        foreach (glob($backupsPath . '/*.tar.gz') ?: [] as $archiveFile) {
            if (!is_file($archiveFile)) {
                continue;
            }
            $fileName = basename($archiveFile);
            $meta = $this->readTarMetadata($archiveFile);

            $backups[] = [
                'folder' => $fileName,
                'format' => 'tar.gz',
                'created_at' => $meta['created_at'] ?? date('c', filemtime($archiveFile)),
                'has_archive' => true,
                'has_database' => (bool) ($meta['database'] ?? true),
                'has_images' => (bool) ($meta['images'] ?? true),
                'include_recordings' => (bool) ($meta['include_recordings'] ?? false),
                'archive_size' => (int) filesize($archiveFile),
                'database_size' => (int) ($meta['database_size'] ?? 0),
                'images_size' => 0,
                'db_name' => (string) ($meta['db_name'] ?? '-'),
            ];
        }

        // Legacy folder backups (database.sql + images.zip)
        foreach (array_filter(glob($backupsPath . '/*') ?: [], 'is_dir') as $folder) {
            $folderName = basename($folder);
            $metadataFile = $folder . '/metadata.json';
            $metadata = is_file($metadataFile) ? (json_decode((string) file_get_contents($metadataFile), true) ?? []) : [];

            $dbFile = $folder . '/database.sql';
            $imgFile = $folder . '/images.zip';

            $backups[] = [
                'folder' => $folderName,
                'format' => 'legacy',
                'created_at' => $metadata['created_at'] ?? date('c', filemtime($folder)),
                'has_archive' => false,
                'has_database' => is_file($dbFile),
                'has_images' => is_file($imgFile),
                'include_recordings' => false,
                'archive_size' => 0,
                'database_size' => is_file($dbFile) ? (int) filesize($dbFile) : 0,
                'images_size' => is_file($imgFile) ? (int) filesize($imgFile) : 0,
                'db_name' => (string) ($metadata['db_name'] ?? '-'),
            ];
        }

        usort($backups, fn ($a, $b) => strcmp((string) ($b['created_at'] ?? ''), (string) ($a['created_at'] ?? '')));

        return $backups;
    }

    private function readTarMetadata(string $archivePath): array
    {
        $out = [];
        exec('tar -xOzf ' . escapeshellarg($archivePath) . ' metadata.json 2>/dev/null', $out, $ret);
        if ($ret !== 0 || empty($out)) {
            return [];
        }
        $decoded = json_decode(implode("\n", $out), true);
        return is_array($decoded) ? $decoded : [];
    }

    private function sanitizeBackupName(string $name): ?string
    {
        $base = basename($name);
        if ($base !== $name || !preg_match('/^[A-Za-z0-9_.-]+$/', $base)) {
            return null;
        }
        return $base;
    }

    private function findBinary(array $candidates): ?string
    {
        foreach ($candidates as $bin) {
            $out = [];
            exec('command -v ' . escapeshellarg($bin) . ' 2>/dev/null', $out, $ret);
            if ($ret === 0 && !empty($out[0])) {
                return trim($out[0]);
            }
        }
        return null;
    }
}
