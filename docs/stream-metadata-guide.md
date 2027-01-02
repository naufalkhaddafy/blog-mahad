# Panduan Format Judul Siaran Live Radio (Metadata Otomatis)

Dokumen ini menjadi acuan standar bagi operator radio (`RadioBOSS`, `BUTT`, `OBS`, `Shoutcast`, `Icecast`) agar sistem **blog-mahad** ([RecordingMetadataParser.php](../app/Support/RecordingMetadataParser.php)) dapat mengekstrak metadata rekaman (`judul`, `pemateri`, `kitab`, `lokasi`, `tipe`, `recorded_at`) secara **konsisten & akurat** tanpa perlu edit manual dan tanpa memakai AI (0 token).

---

## 1. Akurasi Parser Saat Ini (Data Dev: 472 Rekaman)

| Field | Tercakup (dari 472) | Catatan Akurasi |
| :--- | :---: | :--- |
| **Judul bersih** (tanpa `LIVE` / `ONAIR`) | **472 / 472 (100%)** | Semua awalan `LIVE`, `ONAIR`, `ON AIR`, `Siaran Langsung` bersih. |
| **Waktu rekam (`recorded_at`)** | **472 / 472 (100%)** | Diambil dari suffix `WITA` (fallback `created_at`). |
| **Pemateri (`speaker`)** | **445 / 472 (94,3%)** | **~97,8%** pada kajian ber-ustadz (`17` rekaman non-ustadz/tes, `10` judul tidak mencantumkan nama ustadz). Tersisa **31** nama unik bersih. |
| **Lokasi (`location`)** | **439 / 472 (93,0%)** | **~99,8%** pada judul yang mencantumkan lokasi. Tersisa **9** lokasi unik bersih. |
| **Kitab (`kitab`)** | **257 / 472 (54,4%)** | **~99,6%** pada judul yang menyebut nama kitab (`~214` sisanya adalah kajian tematik/khutbah/tahsin tanpa kitab). Tersisa **25** kitab unik bersih. |

> **Target 100% di siaran mendatang:** Cukup ikuti format baku di bawah ini pada software broadcast (`RadioBOSS` / `BUTT` / `Icecast` / `Shoutcast`).

---

## 2. Format Baku (Wajib Dipisahkan ` || `)

Gunakan pemisah **` || `** (dua garis tegak dengan spasi di kiri-kanan):

```text
[Label Acara] || [Kitab / Tema] || Ustadz [Nama Lengkap] || [Lokasi]
```

### Format Minimal (Tanpa Nama Kitab / Kajian Tematik)

```text
[Tema / Nama Acara] || Ustadz [Nama Lengkap] || [Lokasi]
```

> **Catatan:** Sistem otomatis menghapus awalan `LIVE`, `ONAIR`, `ON AIR`, dan `Siaran Langsung` saat menyimpan judul rekaman, serta menambahkan akhiran waktu rekam (`- DD Mon YYYY HH:mm WITA`) untuk mengisi `recorded_at`.

---

## 3. Contoh Siap Pakai

| Jenis Kajian | Contoh `songtitle` yang Konsisten |
| :--- | :--- |
| **Kajian Rutin (Kitab)** | `Kajian Rutin Senin \|\| Kitab Ushul Tsalatsah - Beriman Kepada Malaikat \|\| Ustadz Abu Muhammad Ashadi \|\| Masjid Al-Abror - Ponpes Ibnu Katsir` |
| **Dauroh** | `Dauroh Priangan Sesi 1 \|\| Merajut Ukhuwah di Tengah Perbedaan \|\| Ustadz Qomar Zainuddin Abdullah \|\| Masjid Agung Cimahi` |
| **Khutbah Jum'at** | `Khutbah Jumat \|\| Menjaga Lisan dari Talak \|\| Ustadz Abu Faiz \|\| Masjid Abu Bakar Ash-Shiddiq - Ma'had Dhiyaussunnah Cirebon` |
| **Tahsin / Bahasa Arab** | `Indahnya Tahsin Al-Qur'an \|\| Latihan Surat Al-Muthaffifin \|\| Ustadz Ikhwan \|\| Studio Indah Siar 91.8 FM` |
| **Dars Santri** | `Dars Santri \|\| Kitab Manhajus Salikin \|\| Ustadz Helmi Bajri \|\| Masjid Abu Bakar Ash-Shiddiq - Ma'had Dhiyaussunnah Cirebon` |

---

## 4. Aturan Penulisan (Do & Don't)

### Lakukan (Do)
- **Pisahkan setiap elemen dengan ` || `** — jangan digabung dalam satu kalimat panjang.
- **Awali nama pemateri dengan `Ustadz`** di segmen tersendiri, contoh: `|| Ustadz Helmi Bajri ||`.
- **Awali nama kitab dengan kata `Kitab`** (contoh: `Kitab Fathul Majid`) agar pasti masuk filter **Kitab**.
- **Awali lokasi dengan kata standar** (`Masjid`, `Studio`, `Ma'had`, atau `Ponpes`).
- **Gunakan Title Case** (huruf kapital di awal kata), bukan `ALL CAPS` seluruhnya.
- **Gunakan ejaan baku** dari daftar di Bagian 5 agar filter publik tidak terpecah.

### Hindari (Don't)
- **Jangan pakai underscore (`_`)** sebagai pengganti spasi (mis. `LIVE+_Kajian_Rutin_|_...`).
- **Jangan menaruh lokasi langsung setelah nama ustadz tanpa ` || `** (mis. `Ustadz Fulan Masjid Al-Abror`).
- **Jangan menulis `Lisy-Syaikh ...` tanpa `Ustadz ...`** di segmen terpisah — `Lisy-Syaikh` adalah penulis kitab, bukan pemateri.
- **Jangan menambahkan tag teknis streaming** seperti `(KlikHost 1)`, `%2`, `Kanal 3`, atau `- Hafizhahullah -` berlebihan.
- **Jangan menulis typo pada kata kunci utama** (`Usadz`, `Utstadz`, `Ustaz`, `Sutadz`, `Masjio`, `Masjida`, `Studiop`).

---

## 5. Daftar Nama Baku (Referensi Copy-Paste)

### A. Lokasi Baku (9)
- `Masjid Abu Bakar Ash-Shiddiq - Ma'had Dhiyaussunnah Cirebon`
- `Masjid Al-Abror - Ponpes Ibnu Katsir`
- `Studio Indah Siar 91.8 FM`
- `Ma'had Dhiyaussunnah Cirebon`
- `Masjid Asy-Syafi'i Bayasut Cirebon`
- `Masjid Al-Barokah Cipto Cirebon`
- `Masjid At-Taqwa - Sangatta Seberang`
- `Masjid Al-Ittihad Islamic Center Cirebon`
- `Masjid Agung Cimahi`

### B. Kitab Baku (25)
- `Al-Ajurrumiyyah`
- `Al-Arba'in An-Nawawiyyah`
- `Al-Kaba'ir`
- `Al-Kawakib Ad-Durriyyah`
- `Al-Qur'an Kitab Hidayah`
- `Aqidah Wasithiyyah`
- `Aqidatus Salaf wa Ashhabul Hadits`
- `Fathul Majid`
- `Hidayatul Hayara`
- `Iqtidha' Ash-Shirath Al-Mustaqim`
- `Kitabul Ilmi`
- `Kitabul Jami' (Bulughul Maram)`
- `Kitabut Tauhid`
- `Lam'ud Duril Mantsur`
- `Lamhah 'Anil Firaq Adh-Dhallah`
- `Manhajus Salikin`
- `Mukhtashar Sirah Rasul`
- `Raudhatul Anwar`
- `Riyadhus Shalihin`
- `Tadzkiratus Sami'`
- `Tafsir As-Sa'di`
- `Tafsir Juz 'Amma`
- `Taisir 'Allam`
- `Umdatul Ahkam`
- `Ushul Tsalatsah`

### C. Pemateri Baku (31)
- `Ustadz Abdul Hamid`
- `Ustadz Abdul Mu'ti Sutarman`
- `Ustadz Abdurrahman Bengkulu`
- `Ustadz Abiyyu`
- `Ustadz Abu Abdillah Muhammad As-Sarbini`
- `Ustadz Abu Abdirrahman Arif`
- `Ustadz Abu Ahsan`
- `Ustadz Abu Faiz`
- `Ustadz Abu Hamzah Yusuf`
- `Ustadz Abu Irbadh`
- `Ustadz Abu Ismail Arif Dlingo`
- `Ustadz Abu Jarir Bukhori`
- `Ustadz Abu Khuza'ah Arya`
- `Ustadz Abu Muhammad Ashadi`
- `Ustadz Abu Thalhah Abdul Ghofur`
- `Ustadz Abul Abbas Ammar Mu'tasim`
- `Ustadz Abul Abbas Hamzah Al-Fathin`
- `Ustadz Ahmad Syahroni`
- `Ustadz Ayip Syafruddin`
- `Ustadz Hafes Poso`
- `Ustadz Helmi Bajri`
- `Ustadz Ibrohim As-Sewed`
- `Ustadz Ikhwan`
- `Ustadz Muhammad Afifuddin As-Sidawy`
- `Ustadz Muhammad Rijal`
- `Ustadz Muhammad Syahril`
- `Ustadz Muhammad Umar As-Sewed`
- `Ustadz Nu'man`
- `Ustadz Qomar Zainuddin Abdullah`
- `Ustadz Syauqi`
- `Ustadz Yazid Cileungsi`

---

## 6. Kata Kunci Deteksi Tipe Otomatis

| Tipe | Kata Kunci di Judul |
| :--- | :--- |
| **`dauroh`** | `dauroh`, `daurah`, `tabligh akbar` |
| **`khutbah`** | `khutbah`, `jum'at`, `jumat` |
| **`tahsin`** | `tahsin`, `tajwid`, `murottal`, `nahwu`, `shorof`, `bahasa arab` |
| **`spesial`** | `spesial`, `tematik`, `bedah buku`, `nikah`, `muslimah` |
| **`rutin`** | *(default jika tidak cocok kata kunci di atas)* |

---

## 7. Menambah Nama Baru & Menjalankan Backfill

Jika muncul nama ustadz/lokasi/kitab baru atau ejaan typo baru, tambahkan di [RecordingMetadataParser.php](../app/Support/RecordingMetadataParser.php):
- **Ustadz** → konstanta `SPEAKER_ALIASES`
- **Lokasi** → aturan regex di `cleanLocation()`
- **Kitab** → aturan regex di `cleanKitab()`

Lalu jalankan backfill (tanpa AI / 0 token):

```bash
# Pratinjau tanpa menyimpan
docker exec blog-mahad php artisan recordings:backfill-metadata --force --normalize --dry-run

# Eksekusi pembaruan metadata + rapikan judul (hapus LIVE / ONAIR)
docker exec blog-mahad php artisan recordings:backfill-metadata --force --normalize
```

> Untuk koreksi satu rekaman spesifik, gunakan **Admin → Rekaman Audio → Studio**.
