# Changelog

Semua perubahan penting pada proyek **Kajian Islam Sangatta (`blog-mahad`)** didokumentasikan di file ini.

Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan penomoran versi mengikuti [Semantic Versioning](https://semver.org/lang/id/).

> **Catatan Versioning Otomatis:**
> Tag versi (`vX.Y.Z`) dibuat otomatis oleh GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) berdasarkan format *Conventional Commits* pada branch `main`:
> - `BREAKING CHANGE:` atau `!:` → **MAJOR** (`X+1.0.0`)
> - `feat:` → **MINOR** (`X.Y+1.0`)
> - `fix:` / lainnya → **PATCH** (`X.Y.Z+1`)

---

## [v1.7.0] — 2027-01-02

*Branch: `dev` → `main`*

### Added
- **Metadata Terstruktur Rekaman Audio (`recordings`):**
  - Migrasi `2027_01_02_000300_add_metadata_to_recordings_table.php` menambahkan kolom nullable & terindeks `speaker`, `kitab`, `location`, `type` (default `rutin`), `recorded_at`, dan `notes` secara idempotent (`Schema::hasColumn`).
  - Parser terpusat **`App\Support\RecordingMetadataParser`** (deterministik, 0 token AI) untuk mengekstrak & menormalkan judul (`LIVE`/`ONAIR`/`Siaran Langsung`), **pemateri** (`SPEAKER_ALIASES`, 127 → 31 nama baku), **lokasi** (`cleanLocation()`, 98 → 9 lokasi baku), **kitab** (`cleanKitab()`, 105 → 25 kitab baku), **tipe** (`rutin`/`dauroh`/`khutbah`/`tahsin`/`spesial`), serta **`recorded_at`** dari akhiran `WITA`.
  - Otomatis mengisi metadata saat rekaman live selesai (`ProcessChannelStatsJob::finalizeRecording()`), saat upload manual (`store()`), update (`update()`), maupun normalisasi massal (`bulkNormalizeTitle()`).
- **Command Backfill Metadata & Durasi (`recordings:backfill-metadata`):**
  - Mendukung flag `--force`, `--normalize` (merapikan judul & menghapus awalan `LIVE`/`ONAIR`), **`--with-duration`** (membaca durasi asli MP3 via `ffprobe`), dan `--dry-run`.
- **Editor Metadata Pencarian di Audio Studio (`Recordings/Studio.tsx`):**
  - Form edit manual untuk `speaker`, `kitab`, `location`, `type`, `notes`, dan tampilan `recorded_at`.
- **Filter Cepat di Admin `/recordings`:**
  - Pencarian kini mencakup `title`, `speaker`, `kitab`, `location`, dan nama `channel`.
  - Menambahkan filter dropdown **Status** (`Published`/`Draft`), **Tipe**, dan **Pemateri** (daftar unik bersih dari DB).
- **Panduan Format Judul Siaran Live (`live-stream.tsx` & `docs/stream-metadata-guide.md`):**
  - Panel lipat **"Panduan Format Judul Siaran"** di halaman **Monitoring → Live Stream** lengkap dengan format baku `||`, aturan Do & Don't, kata kunci tipe, dan 4 template siap salin.
  - Dokumentasi lengkap referensi operator di `docs/stream-metadata-guide.md` termasuk tabel akurasi parser serta daftar baku **9 Lokasi**, **25 Kitab**, dan **31 Pemateri**.

### Changed
- **Toolbar Filter Publik `/audio` (`Blogs/AudioKajian/Index.tsx`):**
  - Disederhanakan menjadi satu kartu filter ringkas: pencarian, dropdown **Urutkan** (`Terbaru`/`Terlama`/`Terpopuler`), tombol **Filter** (panel lanjutan **Pemateri**, **Kitab**, **Lokasi**, **Channel**, **Tahun** collapse secara default di desktop & mobile), dan chip filter aktif yang bisa dilepas (`×`).
  - Menghapus tab **Rutin** dan **Spesial** (tersisa **Semua**, **Dauroh**, **Khutbah**, **Tahsin**; semua rekaman tetap muncul di tab **Semua**).
  - Menambahkan deduplikasi otomatis opsi dropdown **Kitab** & **Lokasi** serta menampilkan **durasi** dan **jumlah putar (`play_count`)** pada setiap kartu audio.
  - Empty state kini memakai `hasAnyFilter` & `resetFilters`.
- **Redesign Tabel Admin `/recordings` (`Recordings/Index.tsx`):**
  - Baris lebih rapi dan mudah dipindai: badge tipe berwarna, badge `Merekam` berkedip, pill channel, judul dengan tooltip teks penuh, baris metadata (`speaker` / `kitab` / `location`), tanggal WITA / ukuran / durasi / `play_count×`, audio player ringkas `h-8`, dan label `Publik`/`Draft`.
- **Redesign Halaman Admin `/channels` (`Channels/Index.tsx`):**
  - Mengganti strip horizontal `overflow-x-auto` dengan grid kartu responsif (`1` kolom mobile, `2` kolom `xl`) tanpa scroll horizontal, ringkasan status (`Total`/`Live`/`Standby`/`Nonaktif`), fallback ikon `Radio`, badge `LIVE` berkedip, serta footer 3 kontrol tunggal (`Live`, `Auto Rec`, `Aktif`) tanpa duplikasi switch.
  - Form tambah/edit 12 kolom responsif dengan pencegahan state race saat menutup form edit.

### Fixed
- **Model `Recording.php`:** Menambahkan `$casts` (`is_published`, `recorded_at`, `duration`, `file_size`, `play_count`) dan menghapus kurung kurawal `}` berlebih.
- **Partial `UploadImageChannel.tsx` & `ModalChannel.tsx`:** Memperbaiki bentrok `id="image"` antara input file dan URL, menambahkan `type="button"` pada tombol hapus preview agar tidak memicu submit form, menambahkan `accept="image/*"`, serta ikon `Trash2` sejajar pada menu aksi.

---

## [v1.6.1] — 2027-01-02

*Branch: `dev` → `main`*

### Fixed
- **Redirect Kartu Shortcut Jadwal di Beranda (`Home/Index.tsx`):** Mengarahkan kartu **Jadwal** (*Taklim & dauroh*) di bawah Radio Studio ke `/jadwal-kajian` (sebelumnya masih `/belajar-islam?category=info-taklim`).
- **Normalisasi Judul Rekaman (`RecordingController::normalizeRecordingTitle`):** Diperbaiki agar mengenali dan membersihkan prefix `LIVE`, `ONAIR`, `ON AIR`, `LIVE STREAMING`, dan `SIARAN LANGSUNG` baik dengan maupun tanpa pemisah, segmen pipe berulang, tanda hubung dekoratif (`-hafidzahullah-`, `- HAFIZHAHULLAH -`, `-rahimahullah-`, `-radhiyallahu anhu`), serta mengubah judul ALL CAPS menjadi *Title Case* rapi sambil menjaga akronim (`FM`, `LC.`, `WITA`, dll.) dan timestamp asli.
- **TypeScript `0 Error`:** Menambahkan deklarasi tipe modul `resources/js/types/react-day-picker.d.ts` dan cast `style` pada `ReoderList.tsx` sehingga `npx tsc --noEmit` lulus bersih tanpa error.

### Changed
- **Pembersihan Sitemap & `llms.txt`:** Mengganti referensi `/belajar-islam?category=info-taklim` menjadi `/jadwal-kajian` pada `sitemap.blade.php` & `sitemap-pages.blade.php`, mengubah prioritas/frekuensi beranda ke `daily`, serta merapikan entri arsip dan menambahkan link feed `jadwal-kajian.ics` pada `public/llms.txt`.

---

## [v1.6.0] — 2027-01-02

*Branch: `dev` → `main`*

### Added
- **Feed Langganan Kalender Publik (`/jadwal-kajian.ics`):**
  - Endpoint `GET /jadwal-kajian.ics` (`text/calendar`, RFC 5545, WITA `Asia/Makassar`, `REFRESH-INTERVAL:PT6H`, `RRULE:FREQ=WEEKLY` untuk rutin, `VALARM -PT30M`, melewati event sekali jalan yang sudah lewat).
  - Menambahkan **`LAST-MODIFIED`** dan **`SEQUENCE`** (integer monotonik dari `updated_at`) pada feed `/jadwal-kajian.ics` maupun unduhan satuan `/jadwal-kajian/{schedule}/ics` agar aplikasi kalender lebih akurat memperbarui jadwal yang diedit.
  - Tombol **Langganan Kalender** (`webcal://...`) dan **Salin Link Feed** pada hero halaman `/jadwal-kajian`.
- **Audit & Cleanup Penyimpanan Audio (`/system-health`):**
  - `auditAudioStorage()` dan endpoint `POST /system-health/cleanup-audio` (`super-admin`) untuk mendeteksi dan membersihkan file MP3 yatim di disk maupun baris rekaman DB tanpa file fisik (tercatat di `ActivityLog`, mengabaikan rekaman berstatus `recording`).
- **Status Backup Terakhir & Tombol "Backup Sekarang" (`/settings/site`):**
  - Menampilkan nama arsip `.tar.gz` terakhir, ukuran, waktu selesai (WITA), indikator job yang sedang berjalan, serta tombol pemicu backup manual langsung di kartu **Backup Otomatis**.
- **Pengaturan `whatsapp_channel_url` (`/settings/site`):**
  - Menambahkan field Link Channel WhatsApp dan menghubungkannya bersama `social_telegram` ke footer dan kartu CTA *"Tetap Terhubung"* di beranda `/` (fallback ke tautan resmi lama bila kosong).
- **Tombol Aksi Langsung di Banner Highlight Beranda:**
  - Menambahkan tombol **`Detail`** dan **`Kalender`** (Google Calendar) langsung di banner countdown kajian terdekat pada beranda `/`.

### Changed
- **Meta Description SEO Beranda:** `site_tagline` dari `/settings/site` kini digunakan sebagai meta description default halaman `/`.
- **Deduplikasi Highlight Jadwal Beranda:** Jadwal yang sudah tampil di banner highlight countdown tidak lagi diduplikasi di list/tabel bawahnya (kontainer tabel otomatis disembunyikan jika hanya ada 1 jadwal aktif).

---

## [v1.5.0] — 2027-01-02

*Branch: `dev` → `main`*

### Added
- **Toggle Auto-Record per Channel Radio (`/channels`):**
  - Migrasi kolom `channels.auto_record` (boolean, default `true`), endpoint `POST /channels/{channel}/toggle-auto-record` (tercatat di `ActivityLog`), switch di form tambah/edit & tiap kartu channel, serta badge `Auto Rec OFF` pada `/radio/live-stream`.
- **Pengaturan Backup Otomatis di Pengaturan Situs (`/settings/site`):**
  - Kartu khusus `super-admin` untuk mengaktifkan/menonaktifkan backup terjadwal (`backup:auto`, zona waktu **WITA**), memilih frekuensi (`daily`, `weekly`, `monthly`), hari, jam eksekusi, retensi (`1–30` arsip `.tar.gz` terbaru), serta opsi sertakan rekaman audio.
  - Seluruh key `backup_*` dikecualikan dari `SiteSetting::allCached()` publik dan `CreateBackupJob` otomatis menghapus arsip lama di luar retensi.
- **SEO & Discovery Jadwal Kajian:**
  - Menambahkan `/jadwal-kajian` ke sitemap XML (`sitemap-pages.blade.php`) dan `public/llms.txt`.
  - Menambahkan Structured Data `Schema.org` `ItemList`/`Event` (JSON-LD, WITA `+08:00`) pada halaman `/jadwal-kajian` (ikut ter-render SSR).
- **Salin Info WA 1-Klik (Admin & Publik):**
  - Helper `formatScheduleWaText()` dan tombol salin teks pengumuman siap kirim WhatsApp di admin `/schedules`, kartu publik `/jadwal-kajian`, serta modal detail jadwal.
- **Pencarian & Filter Pemateri (`/jadwal-kajian` & `/audio`):**
  - Menambahkan input pencarian (judul, kitab, pemateri, lokasi) dan chip filter pemateri di `/jadwal-kajian`, serta memperluas pencarian `/audio` & `/recordings` agar ikut mencocokkan nama channel.
- **Normalisasi Judul Rekaman Massal (`/recordings`):**
  - Endpoint `POST /recordings/bulk-normalize-title` dan tombol **`Rapikan Judul`** untuk membersihkan marker `LIVE`/`ONAIR`, pemisah `||` berulang, dan spasi ganda dengan tetap menjaga timestamp WITA asli.

### Changed
- **Judul Rekaman Dominan / Terbaru (`ProcessChannelStatsJob`):** Melacak durasi aktif judul bermakna per sesi rekaman di Redis (`count` & `last_seen`) — judul paling lama aktif menang (seri → terbaru), diperbarui selama siaran berjalan dan difinalisasi dengan timestamp mulai asli.
- **Auto-Hapus Rekaman Pendek (`< 3 menit`):** Menunggu `0,5 detik` setelah FFmpeg dihentikan sebelum mengukur durasi (`ffprobe`, fallback `64kbps`). Rekaman yang belum di-publish manual dengan durasi `< 180` detik otomatis dihapus (file disk + baris DB + key Redis). Rekaman `>= 180` detik tetap berstatus **Draft** (tidak auto-publish).
- **Auto-Hide Jadwal Selesai di Beranda:** `KajianSchedule::cachedTopUpcoming()` menyembunyikan jadwal `dauroh`/`spesial` yang sudah lewat dari 5 slot beranda `/` dan marquee atas (`/jadwal-kajian` tetap menampilkan arsip `Selesai`).
- **Koneksi `site_settings` ke `Footer`:** `site_name`, `site_tagline`, `contact_whatsapp` (`wa.me`), `contact_email` (`mailto:`), `social_telegram`, `social_instagram`, `social_youtube`, dan `stream_youtube_url` kini tampil dinamis di footer (dengan fallback tautan resmi bila kosong).

### Fixed
- **Tombol Aksi `/jadwal-kajian` & Modal Detail:** Diubah ke `flex-nowrap` dengan `whitespace-nowrap` agar semua tombol (`Detail`, `G. Calendar`/`Google Calendar`, `.ICS`, `Salin WA`) tetap sejajar rapi dalam 1 baris.
- **Link Footer & Konsistensi:** Tautan *Info Kajian* di footer diarahkan ke `/jadwal-kajian`.

---

## [v1.4.2] — 2027-01-02

*Branch: `dev` → `main`*

### Fixed
- **Koneksi AI BYOK Custom OpenAI-compatible (9router):** Menambahkan `'stream' => false` dan header `Accept: application/json` pada request `/chat/completions` di `AiSummaryService` agar gateway yang default streaming/non-JSON tidak mengalami timeout (`cURL error 28`).

---

## [v1.4.1] — 2027-01-02

*Branch: `dev` → `main`*

### Fixed
- **Penanganan error jaringan/DNS di `ProcessChannelStatsJob`:** Membungkus request `/stats?sid=1&json=1` dan webhook n8n dengan `try/catch` sehingga gangguan DNS/timeout sementara dicatat sebagai `Log::warning` (tidak membanjiri `failed_jobs`) dan logika grace period 5 menit tetap bekerja.
- **Pemisahan indikator kesehatan Queue di `/system-health`:** Memisahkan kartu **Queue Worker (Horizon)** (cek master supervisor Horizon langsung di Redis) dari kartu **Failed Jobs** agar jumlah job gagal lama tidak terlihat seperti queue terputus.

### Added
- **Prune otomatis `failed_jobs`:** Menambahkan jadwal harian `queue:prune-failed --hours=168` di `routes/console.php`.

---

## [v1.4.0] — 2027-01-02

*Branch: `dev` (menunggu rilis ke `main`)*

### Added
- **Jadwal Kajian & Dauroh (`/schedules`, `/jadwal-kajian`):**
  - Manajemen CRUD jadwal kajian dengan tipe `rutin`, `spesial`, dan `dauroh`, toggle aktif, urutan, serta upload poster (otomatis dioptimasi ke **WebP**).
  - Halaman publik `/jadwal-kajian` dengan filter kategori, pratinjau & unduh poster (`ScheduleDetailDialog`), integrasi **Google Calendar**, dan unduhan pengingat kalender **`.ics`** (RFC 5545, konversi WITA→UTC, `RRULE:FREQ=WEEKLY` untuk kajian rutin, `VALARM -PT30M`).
  - Tabel jadwal kajian di beranda `/` (maks. 5 jadwal aktif teratas terurut otomatis di WITA) dengan banner countdown langsung ke kajian terdekat (prioritas `dauroh`/`spesial` di atas `rutin`).
  - Tampilan responsif bebas scroll-X: **list bertumpuk di mobile** + **tabel 4 kolom fokus judul di desktop**; badge jenis/status berada di samping waktu; highlight latar + garis aksen kiri untuk `dauroh`/`spesial` yang belum lewat, dan penanda `Selesai` redup untuk yang sudah lewat.
  - Menu navbar langsung menuju **Jadwal Kajian** di atas **Info Mahad**.
- **Announcement Bar Marquee Otomatis (`AnnouncementBar`):**
  - Menampilkan pengumuman situs manual diikuti hingga 3 kajian terdekat secara berurutan dengan pemisah `◆` dan animasi marquee mulus tanpa celah di semua lebar layar (berhenti saat hover, menghormati `prefers-reduced-motion`, muncul kembali setiap refresh halaman).
- **Pengaturan Situs Mandiri & AI BYOK (`/settings/site`):**
  - Halaman mandiri terpisah dari menu Profile Settings untuk mengelola identitas situs, kontak, media sosial, pengumuman beranda, toggle promo Al-Qur'an, dan URL live stream YouTube.
  - Konfigurasi **AI BYOK** (`super-admin`) terenkripsi (`Crypt::encryptString`) untuk provider **Gemini, OpenAI, Groq, OpenRouter, dan Custom OpenAI-compatible** beserta tombol **Test Koneksi AI**, ekstraksi jadwal kajian dari teks, dan generator ringkasan WhatsApp.
- **Backup & Restore `.tar.gz` Asinkron (`/backup`):**
  - Backup berjalan di background queue (`CreateBackupJob` via Horizon) dengan polling status otomatis agar pengguna bisa berpindah halaman.
  - Format arsip terkompresi `.tar.gz` (`metadata.json`, `database.sql`, folder `public/` dengan opsi `include_recordings`), mendukung restore 1-klik dan upload `.tar.gz`/`.tgz`/`.tar`/legacy `.sql`/`.zip` dengan sanitasi path traversal.
- **Peningkatan Panel Admin & Monitoring:**
  - **Changelog Viewer (`/changelog`):** Halaman riwayat rilis di admin dengan filter kategori, pencarian, tampilan raw markdown + salin, serta badge versi yang dapat diklik di footer sidebar.
  - **Activity Log (`/activity-logs`, `super-admin`):** Audit perubahan penting untuk postingan, rekaman, channel, pengaturan situs, jadwal kajian, backup, dan monitoring.
  - **Status Layanan & Kontrol Cache (`/system-health`, `super-admin`):** Cek koneksi DB, Redis, Reverb TCP, SSR TCP, failed jobs queue, rincian ukuran disk/backup, tombol Clear Cache, dan Test Webhook n8n.
  - **Command Palette (`Ctrl+K`) & Notification Bell:** Pencarian cepat lintas konten admin dan lonceng notifikasi dengan penanda sudah dibaca (`localStorage`).
  - **Upgrade System Logs (`/log`):** Pemilih file log harian, filter level beserta jumlah, pencarian, pewarnaan baris, tab Laravel vs FFmpeg, auto-refresh 10 detik, dan unduh file log.
  - **Statistik Audio (`play_count`):** Pelacakan jumlah putar rekaman (aman terhadap Range request) serta widget *Rekaman Audio Populer* dan *Distribusi Artikel per Kategori* di `/visitors`.
  - **Real-time WebSocket di Admin:** Hook `useRadioEcho` di halaman Dashboard dan Live Stream (badge `Realtime`/`Offline WS` & pengurutan otomatis).

### Changed
- **Optimasi Gambar Konsisten ke WebP:** Upload logo/gambar channel radio (`ChannelController`) kini ikut memakai `ImageUploader::storeOptimized()` (maks. `800px` WebP) sehingga seluruh upload gambar (postingan, banner, poster kajian, dan logo channel) teroptimasi konsisten.
- **Label Publik:** Mengubah teks `"Berulang mingguan"` → `"Kajian mingguan"` pada dialog detail jadwal dan status `"Rekaman Kajian"` → `"Radio Online"` pada kartu Radio Studio di beranda.

### Fixed
- **Masalah Login Admin di Dev & Android Chrome:** Perbaikan deteksi HTTPS di `TrustCloudflareIp` (header `CF-Visitor` / `X-Forwarded-Proto`) agar URL form tidak menjadi HTTP (Mixed Content), serta perubahan endpoint submit login ke `/login`.
- **Layar "Koneksi Terputus" Palsu (`public/sw.js`):** Service Worker dibatasi hanya mencegat navigasi `GET` same-origin agar tidak mengganggu XHR, POST, HMR, atau request lintas domain.
- **Overflow Horizontal Mobile:** Mengubah elemen pengukur lebar tersembunyi `AnnouncementBar` dari `fixed` menjadi `absolute w-max` di dalam `overflow-hidden`, menambah `overflow-x-clip` pada layout publik & header (tanpa merusak `sticky top-0`), serta `w-full flex-1` pada banner countdown jadwal.
- **Parsing Changelog & Delete Gambar Lama:** Perbaikan flag `/u` regex UTF-8 pada parser changelog dan tanda kurung kondisi penghapusan gambar lama di `ChannelController::update()`.

---

## [v1.3.2] — 2027-01-01

*Commit: `4ca4efd` · Deploy produksi: `2027-01-01T23:44:44Z`*

### Fixed
- **Default log rotation harian (`config/logging.php`):** Mengubah default `LOG_STACK` dari `'single'` menjadi `'daily'` (retensi 14 hari), sehingga log tetap berotasi otomatis meskipun variabel belum diset di `.env`.
- **Idempotent release tagging (`.github/workflows/deploy.yml`):** Menambahkan `git fetch --tags --force` dan pengecekan keberadaan tag/GitHub Release sebelum membuatnya agar rerun workflow tidak gagal dengan error `tag already exists`.

---

## [v1.3.1] — 2027-01-01

*Commit: `e940c45` · Deploy produksi: `2027-01-01T23:30:08Z`*

### Fixed
- **Error 500 pada halaman System Logs (`/log`):** Mengganti pembacaan file penuh (`file()`) di `MonitoringController::logs()` dengan helper `tailFileLines()` berbasis `fopen`/`fseek` (maks. 1 MB dari akhir file) agar file `laravel.log` berukuran besar tidak menyebabkan *memory exhaustion*.
- Menambahkan dukungan pembacaan otomatis file rotasi harian `laravel-*.log` terbaru (fallback ke `laravel.log`) serta pembacaan aman `ffmpeg-*.log` (50 baris terakhir per file).

---

## [v1.3.0] — 2027-01-01

*Commit: `fbb47b3`..`bdee457` · Deploy produksi: `2027-01-01T23:07:16Z`*

### Added
- **Redesign Admin UI & fitur manajemen konten (`fbb47b3`):**
  - Posts: bulk action, trash/restore, pencarian cepat, dan quick-toggle status.
  - Recordings: bulk publish rekaman kajian.
  - Visitors: fitur export data pengunjung ke CSV (`/visitors/export`).
  - Media uploader dengan dukungan optimasi WebP.
  - Invalidasi `PublicCache` otomatis saat konten berubah.
  - Middleware `TrustCloudflareIp` dan konfigurasi `trusted_proxies` Caddyfile agar IP pengunjung asli di balik Cloudflare Tunnel tercatat akurat.
- **Audio Studio Editor (`bdee457`):**
  - Editor audio satu ruang di `/recordings/{id}/edit` (`RecordingController::edit`/`update` + `Recordings/Studio.tsx`) untuk mengganti file audio, memilih channel, tanggal rekaman, dan atribut lainnya.
  - Menyatukan menu dropdown rekaman menjadi satu tautan langsung `Edit di Studio`.
- **Upgrade Monitoring Live Stream (`bdee457`):**
  - `/radio/live-stream` sekarang menampilkan **seluruh channel radio yang aktif** (tidak lagi hanya status `live`).
  - Pembeda visual tegas antara status **LIVE ON AIR**, **REKAMAN / AKTIF**, dan **OFFLINE**, ringkasan jumlah channel & pendengar, tombol Refresh, dan tautan *Buka Stream*.
  - Pengurutan deterministik: *Live* paling atas, lalu *Aktif/Rekaman* berdasarkan pendengar terbanyak, lalu *Offline*.
- **Upgrade Chart Visitor Stats (`bdee457`):**
  - Komponen grafik interaktif baru (`VisitorCharts.tsx`) berbasis SVG + Tailwind tanpa dependensi tambahan.
  - *Trafik Kunjungan*: toggle **Area** (kurva halus *Page Views* + garis *Visitor Unik*) dan **Bar**, ringkasan total/rata-rata/puncak, serta tooltip hover/tap.
  - *Demografi Pengunjung*: perbandingan Desktop vs Mobile dengan *ratio bar* & grafik *stacked column*, serta donut chart SVG interaktif untuk distribusi browser.

### Changed
- **Responsif mobile seluruh panel Admin (`bdee457`):** Perbaikan overflow horizontal dan padding di `app-content`, `app-sidebar-header`, `DataTable`, `ModalUser`, `PreviewModal`, `Backup`, `Banner`, `Channels`, `Categories`, `Tags`, `Users`, dan `Recordings`.
- **Dashboard (`bdee457`):** Merapikan bar chart kunjungan agar lebih rapat/kompak dengan label adaptif dan bebas overflow.

### Fixed
- **Logo channel di Live Stream (`bdee457`):** Mengganti banner gelap `object-cover` yang memotong/menghilangkan logo `100×100` dengan avatar `ChannelLogo` (`object-contain`) lengkap dengan fallback ikon `Radio` (`onError`) dan dukungan URL absolut maupun `/storage/...`.
- **Bug tipe data statistik Visitor (`bdee457`):** Casting integer eksplisit untuk `total_views`, `unique_visitors`, `mobile_views`, `desktop_views`, `browserStats`, dan `topPages` (sebelumnya `SUM()` MySQL mengembalikan string sehingga penjumlahan di legend menjadi penggabungan teks).
- **Bug parsing tanggal Visitor Stats (`bdee457`):** Menggunakan `parseLocalDate` agar tanggal `YYYY-MM-DD` tidak bergeser hari karena zona waktu UTC.
- **Race condition cache produksi (`bdee457`):** Menambahkan locking `flock` di `docker/production/docker-entrypoint.sh` (`warm_cache_locked`) dan mekanisme tunggu cache (`wait_for_cache`) pada `queue`/`scheduler` serta `deploy.sh` agar proses `optimize:clear` bersamaan tidak menghapus `routes-v7.php` saat migrasi. *(Sebelumnya menyebabkan auto-rollback percobaan awal `v1.3.0` ke `v1.2.0` pada `22:31:20Z`.)*
- **Akses SPA ke Audio Studio (`bdee457`):** Mengganti panggilan `route('recordings.*')` dengan URL literal agar tidak terblokir cache Ziggy lama.

---

## [v1.2.0] — 2027-01-01

*Commit: `53f4413`..`9f0f753` · Deploy produksi: `2027-01-01T21:50:45Z`*

### Added
- **Jadwal Sholat & Kalender Hijriah (`9f0f753`):** Menampilkan jadwal sholat WITA beserta tanggal Masehi dan Hijriah (dengan fallback lokal Android Chrome `53f4413`).
- **Fitur Audio Kajian (`9f0f753`):** *Sleep timer*, resume posisi pemutaran terakhir, dan filter berdasarkan ustadz.
- **SEO, Feed & Integrasi AI (`9f0f753`):** RSS feed (`/feed.xml`), `/llms.txt`, *Table of Contents* (TOC) artikel, serta header keamanan HTTP.
- **Polesan UI Publik (`53f4413`):** Equalizer bars animasi, lightbox poster kajian, tombol floating pengatur ukuran font, accordion audio halus, shimmer emerald, dan notifikasi toast.

### Fixed
- Perbaikan rendering XML `/feed.xml`, cache URL gambar beranda, dan ekstraksi nama pemateri/ustadz.

---

## [v1.1.0] — 2027-01-01

*Commit: `283eed9`..`1df5cae` · Deploy produksi: `2027-01-01T17:22:22Z`*

### Added
- **Redesign halaman publik & halaman error (`95a59c6`..`1df5cae`):** Sistem token desain baru (palet kertas/hijau/emas, font heading serif, pola arsitektural Islami), tata letak beranda, daftar/detail artikel, radio, audio, dan footer gelap.
- **Inertia SSR & SEO (`1df5cae`):** Menjalankan server SSR di produksi untuk perayapan mesin pencari dan pratinjau metadata.
- **WebSocket Siaran Real-Time (`1df5cae`):** Sinkronisasi judul siaran dan jumlah pendengar melalui Laravel Reverb (`RadioUpdate`).
- **CI/CD Zero-Touch (`1df5cae`):** Pipeline GitHub Actions dengan build image GHCR, *Semantic Versioning* otomatis, dan auto-rollback jika healthcheck/migrasi gagal.
- **Lingkungan Dev Docker (`283eed9`..`c75e6c9`):** Nama container & port unik, healthcheck layanan, dan dukungan HMR Vite.

---

## [v1.0] — 2025-03-25

*Commit awal bertag: `0f9ba6e` (mencakup riwayat awal hingga `7b2dccc` sebelum migrasi SemVer `v1.1.0`)*

### Added
- Rilis awal platform blog, siaran radio streaming, dan perekaman kajian otomatis (FFmpeg).
- Fitur dasar manajemen postingan, kategori, tag, banner, channel radio, pengguna, backup, dan monitoring.
- Penambahan fitur bulk delete & filter baris (`2d8d060`), perbaikan rekaman duplikat (`bca1ba3`), dan tombol hentikan rekaman (`7b2dccc`).

---

[v1.6.1]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.6.0...v1.6.1
[v1.6.0]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.5.0...v1.6.0
[v1.5.0]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.4.2...v1.5.0
[v1.4.2]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.4.1...v1.4.2
[v1.4.1]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.4.0...v1.4.1
[v1.4.0]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.3.2...v1.4.0
[v1.3.2]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.3.1...v1.3.2
[v1.3.1]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.3.0...v1.3.1
[v1.3.0]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.2.0...v1.3.0
[v1.2.0]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.1.0...v1.2.0
[v1.1.0]: https://github.com/naufalkhaddafy/blog-mahad/compare/v1.0...v1.1.0
[v1.0]: https://github.com/naufalkhaddafy/blog-mahad/releases/tag/v1.0
