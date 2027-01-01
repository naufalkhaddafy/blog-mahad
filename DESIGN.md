# DESIGN.md — UI Public Kajian Islam Sangatta

Arah: **Modern Islamic Editorial & Bento** — bersih, lega, kontras tinggi, dan stylish dengan
warna inti yang diturunkan langsung dari logo resmi **Kajian Islam Sangatta** (`public/assets/logo-kis-new.png`):
hijau zamrud hutan (`#094628`), zamrud pekat (`#06331e`), dan emas tempa (`#c08f34`).

Cakupan: **UI Publik + halaman Error**. Fitur, route, logo, dan logika bisnis tidak diubah.

## Prinsip

1. **Default dark mode di publik.** Halaman publik (`Blogs/*` dan `Error`) otomatis dibuka dalam mode gelap
   tanpa *flash putih*, sementara pilihan manual user (`light`/`dark`) disimpan di `localStorage`.
2. **Adaptif & ringan.** Header sticky menggunakan latar adaptif transparan (`bg-background/85 backdrop-blur-md`)
   agar logo menyatu alami tanpa kotak tempelan.
3. **Hierarki Bento & Editorial.** Beranda memadukan Bento Grid (Hero Carousel + Live Studio + Quick Portals),
   agenda visual, strip Audio Podcast zamrud gelap dengan kisi bintang delapan (*Rub el Hizb*),
   artikel asimetris, dan carousel poster portrait `4:5`.
4. **Tipografi modern & Mushaf Arab.** `Plus Jakarta Sans` (`400–800`) untuk heading, UI, dan isi;
   `Amiri` (`400, 700`) khusus teks Arab RTL (`[dir='rtl']`, `.arabic-text`).
5. **Aksen emas terukur.** Emas `#c08f34` / `#94691a` digunakan untuk badge `LIVE`/`NEW`, garis aksen `── ◆ ──`,
   indikator aktif, progress bar Inertia, dan tombol aksi utama di atas permukaan zamrud gelap.
