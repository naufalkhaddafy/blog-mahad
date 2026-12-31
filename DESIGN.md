# DESIGN.md — UI Public Kajian Islam Sangatta

Karakter: dakwah yang tenang, serius, seperti membuka kitab. Bukan landing page SaaS.
Semua perubahan UI public wajib mengikuti file ini. Fitur tidak boleh berubah, hanya tampilan dan susunan.

## Warna

Terapkan sebagai variabel CSS (ganti nilai token, struktur `app.css` tetap):

| Token | Light | Dark | Catatan |
|---|---|---|---|
| `--background` | krem kertas `#faf7f0` | hijau-abu gelap `#0c1210` | bukan putih/abu murni |
| `--card` | `#fffdf8` | `#131b17` | sedikit lebih terang dari background |
| `--primary` | hijau tua `oklch(0.37 0.07 160)` | hijau daun `oklch(0.72 0.10 160)` | teks/aksi utama |
| `--accent-gold` | emas redup `#b45309` | `#d97706` | **hanya 2 peran**: item nav aktif + badge event. Dilarang dekorasi |
| `--muted-foreground` | coklat-abu `#5c5a52` | `#a8a79e` | teks sekunder |
| `--border` | `#e7e2d5` | `#253029` | garis tipis kertas |

Aturan: satu layar maksimal 2 warna aksen (hijau + emas). Tidak ada gradien dekoratif, tidak ada glow.

## Tipografi

| Peran | Font | Catatan |
|---|---|---|
| Heading | `Literata` (bunny: `literata:600,700`), serif | judul section, judul kartu, tagline |
| Body/UI | `Instrument Sans` (ada) | biarkan |
| Arab | font arab default (Quran widget) | biarkan |

Heading section: tanpa garis bawah hijau 60px yang berulang. Ganti: serif tebal + kicker kecil uppercase sans di atasnya (label section).

## Bentuk & garis

- Radius: `--radius: 0.5rem`. Radius besar (rounded-2xl/3xl) dihapus dari kartu.
- Kartu: tanpa nested border; hierarki pakai latar `--card`, border 1px `--border`, shadow hanya hover (`shadow-sm`).
- Ornamen geometri Islami (8-point star, garis): hanya di header strip dan footer, opacity rendah, satu warna. Dilarang di kartu/tombol.

## Ritme beranda

Urutan: Jadwal kajian terdekat → Radio/live → Artikel → Poster → Tanya Jawab.
Selang-seling bentuk section: strip penuh (jadwal) → list horizontal (radio) → grid kartu (artikel) → grid masonry-ish (poster) → list 2 kolom (QnA). Tidak boleh dua section grid-2 berturut-turut.

## State

Setiap list punya 3 state:
- Loading: `SkeletonCards` (ada).
- Empty: ikon + 1 kalimat sebab + 1 ajakan. Tanpa tombol "Lihat Lainnya" saat kosong.
- Error: kartu kecil dengan tombol coba lagi.

## Interaksi

- Dial motion: 150ms ease-out untuk hover/state. Tanpa animasi masuk bertingkat.
- Semua tombol/panel: focus-visible ring `--primary`.
- Modal: `max-h-[85dvh] overflow-y-auto`, tombol × selalu ada, simpan penolakan di localStorage.

## Tertahap (larangan)

- Tidak menambah fitur, route, atau logika.
- Tidak mengganti logo.
- Tidak memakai data palsu di UI.
- Setiap perubahan harus lolos di light + dark, mobile 375px, dan keyboard-only.
