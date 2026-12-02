# PRD: Tanah Batak — Peta 3D Interaktif Budaya dan Geografi

**Versi:** 0.3 (Audit-Hardened · Siap Eksekusi Fase 0/1) · **Tanggal:** 2 Desember 2026  
**Stack Terpilih:** Next.js 15 (App Router SSR) + MapLibre GL JS (3D Terrain) · NestJS (Modular Monolith) · Go (Worker & CLI Geodata) · PostgreSQL 16/PostGIS 3.4 + PgBouncer · Redis 7 · S3 + CDN  
**Dokumen Terkait:** [Indeks Dokumentasi](./README.md) · [Checklist Eksekusi](./EXECUTION-CHECKLIST.md) · [Laporan REA](./rea-danielyesung-report.md) · [Design System](./DESIGN-SYSTEM.md) · [Tech Stack & Libraries](./TECH-STACK-AND-LIBRARIES.md) · [Riset Peta & Geodata Batak](./RESEARCH-BATAK-MAP-GEODATA.md) · [Panduan Editorial & Etika Budaya](./CMS-EDITORIAL-AND-CULTURAL-GUIDE.md)

---

## 1. Ringkasan Eksekutif

- **Pernyataan Masalah (Problem Statement):** Pengetahuan mengenai geografi, marga/merga, adat, sejarah, dan aksara enam puak Batak tersebar di banyak sumber tidak terstruktur, sulit ditelusuri keterkaitannya dengan lokasi geografis, serta kerap digeneralisasi seolah hanya ada satu versi adat. Generasi muda perantau, pelajar, wisatawan, dan peneliti belum memiliki rujukan digital terverifikasi yang menyatukan konteks ruang dan budaya secara menarik sekaligus mudah disitasi.
- **Solusi yang Diusulkan:** **Tanah Batak** adalah platform web edukasi dan pelestarian budaya dengan **peta 3D interaktif Sumatera Utara** (berpusat di Danau Toba) sebagai pengalaman eksplorasi utama, terhubung ke basis data budaya terstruktur, bersumber terverifikasi, dan halaman konten **SSR ber-URL stabil** yang dapat diakses tanpa 3D serta terindeks mesin pencari.
- **Alur Utama (MVP):** Pengguna membuka peta 3D Sumatera Utara (`Level 0 Overview`) → memilih wilayah puak, misalnya Toba (`Level 1 Puak`) → kamera terbang mendekat menampilkan hotspot seperti Pulau Samosir, Pusuk Buhit, Balige, dan Bakara → mengklik Samosir (`Level 2 Hotspot`) untuk membuka panel tab MVP (**Marga, Adat, Lagu, Sejarah**; ekspansi Fase 2 menambah *Ulos, Kuliner, Wisata, Tokoh, Rumah Adat*) → mengklik item marga untuk membuka halaman detail SSR ber-URL stabil tanpa kehilangan posisi kamera saat kembali.
- **Kriteria Keberhasilan Utama:**
  - `100%` entitas berstatus `published` (termasuk profil `puak` dan titik `places`) memiliki minimal 1 sumber rujukan dan status `verified`.
  - `LCP <= 2,5 detik` (4G), `INP <= 200ms`, `CLS <= 0,1`, dan rata-rata `>= 30 fps` pada adegan 3D di perangkat uji Android RAM 4 GB.
  - `>= 40%` sesi eksplorasi membuka `>= 2` hotspot; SLA triase laporan koreksi `<= 3 hari kerja`.

---

## 2. Tujuan dan Non-Tujuan

### Tujuan
1. Memberi pengalaman eksplorasi geografi dan budaya enam puak Batak (**Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing**) secara proporsional tanpa Toba-sentrisme.
2. Menyatukan data budaya terstruktur (marga/merga, adat, lagu, sejarah, dan konten ekspansi) yang terikat langsung ke wilayah & koordinat PostGIS.
3. Menjamin sumber rujukan, status verifikasi narasumber, dan pemisahan variasi adat antar puak/marga.
4. Menyediakan CMS internal dengan alur editorial aman (`draft → review → published → archived`), revisi konten live terpisah, dan manajemen laporan koreksi.

### Non-Tujuan (Versi 1)
- Bukan forum, media sosial, atau marketplace.
- Bukan otoritas tunggal penentu adat; menampilkan ragam tradisi bersumber serta menghormati perbedaan wacana identitas historis lintas puak.
- Bukan penerjemah bahasa daerah penuh (hanya glosarium P1 dan konverter Surat Batak P2).
- Tidak menyediakan kontribusi artikel publik bebas tanpa moderasi (partisipasi publik v1 terbatas pada **formulir laporan koreksi termoderasi**, `F-26`).

---

## 3. Pengguna Sasaran

| Persona | Kebutuhan Utama | Fitur Kunci |
|---|---|---|
| **Generasi muda Batak (perantau)** | Mengenal asal marga/merga, struktur kekerabatan, dan lagu daerah | Peta 3D, direktori marga, silsilah, lagu |
| **Pelajar & mahasiswa** | Bahan ajar dan referensi yang dapat dirujuk | Halaman SSR bersumber jelas, glosarium, kuis |
| **Wisatawan** | Memahami konteks budaya sebelum/saat berkunjung | Hotspot lokasi, kuliner, rute wisata |
| **Peneliti & pegiat budaya** | Data terstruktur dengan sitasi, variasi puak, dan pencarian akurat | Referensi per konten, filter variasi, pencarian |
| **Tim konten, editor, & narasumber adat** | Mengelola, meninjau, memverifikasi, dan mengoreksi isi tanpa developer | CMS RBAC, revisi live terpisah, antrean koreksi |

---

## 4. Referensi Desain, Hasil REA, & Keputusan Frontend

Berdasarkan hasil inspeksi langsung terhadap `https://www.danielyesung.com/?ref=onepagelove` ([Laporan REA](./rea-danielyesung-report.md)):
- **Keputusan Frontend Terkunci:** **Next.js 15 (App Router SSR, React 19)** + **MapLibre GL JS (3D Terrain + Stylized Cartography)**, dengan opsi **Custom Layer Three.js terbatas** di Fase 2/3 hanya untuk model `.glb` landmark ikonik pilihan.
- **Pola yang Diadaptasi:** (1) Boot Poster AVIF (`< 80 KB`) sebagai LCP awal; (2) WebGL2 Capability Gate di `<head>` (`WEBGL_lose_context`); (3) Projected HTML `<button>` overlays dengan roving `tabindex` & viewport culling; (4) Kontrol kamera non-drag lengkap; (5) Drawer desktop (`420px`) ↔ Bottom sheet mobile (`peek/half/expanded`).
- **Pola yang Dihindari:** SPA murni tanpa SSR, routing hash (`/#id`), physics engine (`rapier.wasm`), kontrol avatar `WASD`, dan puluhan `.glb` tanpa koordinat GIS.
- **Identitas Visual:** Mengacu pada [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) dengan token 2-tier lolos WCAG 2.2 AA Light & Dark Mode.

---

## 5. Konsep Peta 3D, UX, & Aksesibilitas

### 5.1 Tingkat Zoom (3 Level)
- **Level 0 — Overview (`z6–z8`):** Lanskap relief 3D Sumatera Utara dengan **Danau Toba sebagai landmark bersama lintas puak** (`is_cross_puak = true`) di pusat visual.
- **Level 1 — Puak (`z9–z10`):** Kamera *fly-to* ke wilayah puak terpilih, menampilkan ringkasan puak (istilah kekerabatan & aksara lokal) dan hotspot.
- **Level 2 — Hotspot (`z11–z13`):** Kamera fokus ke satu titik (dengan *camera screen-space offset* agar tidak tertutup sheet/panel) dan membuka panel tab.

### 5.2 Kategori Hotspot & Enum Kanonik
Kode kanonik tunggal yang dipakai seragam di DB (`content_entity_type`), query API (`type=`, `layers=`, `tab=`), dan UI:
- **MVP (Fase 1):** `clan` (Marga/Merga), `custom` (Adat & Kekerabatan), `song` (Lagu & Musik), `history_event` (Sejarah & Linimasa).
- **Ekspansi Fase 2:** `ulos` (Ulos & Tenun), `dish` (Kuliner), `tourism` (Wisata & Rute), `figure` (Tokoh), `house` (Rumah Adat).
- *Catatan:* Layer filter peta menyaring lokasi berdasarkan keberadaan konten `published` pada `place_content` (bukan dari `places.kind` geografis).

### 5.3 Panel Konten, Gestur Mobile, & Navigasi Kembali
- **Desktop (`>= 1024px`):** Panel samping kanan (`420px`). Tautan `"Profil Lokasi Lengkap"` (`/places/:slug`) di header lokasi; `"Baca Detail Lengkap"` (`/clans/:slug`, dll.) di tiap kartu item.
- **Mobile (`< 768px`):** *Bottom sheet* dengan snap `peek` (25%), `half` (50%), `expanded` (88%), tombol non-drag `Perluas/Perkecil` & `Tutup`, serta isolasi `touch-action` pada tab horizontal dan area baca.
- **Deep Link & Tombol Back:**
  - URL kanonik: `/peta?puak=toba&place=pulau-samosir&tab=clan&layers=clan,custom`.
  - Pose kamera (`lng, lat, zoom, pitch, bearing`) disimpan di `history.state` / `sessionStorage`. Saat kembali (`Back`) dari detail SSR atau memakai Parallel/Intercepting Routes, pose kamera dipulihkan **secara instan tanpa fly-to ulang**.
  - **Cold Landing:** Dari halaman `/clans/:slug`, tombol *"Lihat di Peta"* mengarahkan kamera ke titik `origin` marga (`clan_places`) atau pusat puak utamanya.

### 5.4 Fallback Tanpa 3D & Aksesibilitas (WCAG 2.2 AA)
- **Kesetaraan Fungsional Penuh:** Mode tanpa 3D menyediakan **Peta 2D datar MapLibre (`pitch: 0`, `terrain: null`)** + **Mode Daftar Terstruktur** (Level 0 → 1 → 2, filter kategori, pencarian, dan tur terpandu).
- **Aksesibilitas Kanvas & Keyboard:**
  - **Skip Link** di awal halaman melompat langsung ke Mode Daftar Konten.
  - Kontainer pin proyeksi HTML memakai **roving `tabindex`** (hanya 1 *tab-stop* masuk ke gugus pin; navigasi panah antar pin; maks. `<= 25` pin tak-tercluster di DOM; pin di luar frustum/di balik drawer diberi `inert`).
  - Pembungkus peta memakai `role="region"` + `aria-label`; `<canvas>` memakai `aria-hidden="true"`.
  - **Kontrol Non-Drag Lengkap (`SC 2.5.7`):** Tombol `+`, `-`, Pad Geser (Pan N/S/E/W), Putar/Reset Kompas (`bearing`), dan Toggle Sudut Pandang (`pitch` 2D/3D). Tombol `Mute Ambience` baru tampil mulai **Fase 3 (`F-25`)**.
  - Target sentuh: HUD & Pin Hub `>= 44×44px`; Pin Sekunder `>= 28×28px` (`SC 2.5.8`). Shortcut pencarian memakai **`Ctrl+K` / `Cmd+K`** (menghindari shortcut satu huruf `/` per `SC 2.1.4`).
  - Wilayah `aria-live="polite"` (dengan *debounce*) mengumumkan perubahan puak, filter, dan status loading; `prefers-reduced-motion: reduce` mengganti `flyTo()` menjadi `jumpTo()` instan (`<= 150ms` fade).

---

## 6. Cakupan Fitur

Prioritas: **P0** wajib di MVP (Fase 1), **P1** Fase 2–3, **P2** Fase 3+.

| ID | Fitur | Prioritas | Fase | Catatan & Lingkup |
|---|---|---|---|---|
| **F-01** | Peta 3D interaktif (3 level zoom, fly-to, clustering, layer toggle) | P0 | 1 | MapLibre GL JS 3D + `.pmtiles` Lossless WebP + roving HTML overlay |
| **F-02** | Panel konten per hotspot bertab | P0 | 1 | **MVP:** `clan`, `custom`, `song`, `history_event`. **Fase 2:** `ulos`, `dish`, `tourism`, `figure`, `house` |
| **F-03** | Profil enam puak | P0 | 1 | Wilayah, bahasa, varian Surat Batak, pakaian, rumah adat. Non-Toba menampilkan profil & status Fase 2 |
| **F-04** | Direktori marga/merga (cari, filter per puak & huruf awal, relasi teks) | P0 | 1 | Mendukung M:N `clan_puak` & pencarian toleran typo + `aliases` |
| **F-05** | Adat & sistem kekerabatan | P0 | 1 | *Dalihan Na Tolu*, *Dalian Na Tolu*, *Rakut Sitelu*, *Tolu Sahundulan*, *Sulang Silima*; variasi terpisah |
| **F-06** | Lagu & musik (metadata, pemutar berizin / tautan resmi, transkrip) | P0 | 1 | Kepatuhan UU Hak Cipta No. 28/2014 + transkrip WCAG 1.2.1 |
| **F-07** | Sejarah & linimasa | P0 | 1 | Tahun eksak & rentang era/abad; narasi berimbang lintas kepercayaan |
| **F-08** | Pencarian global | P0 | 1 | Mencakup **tempat (`place`), puak, marga, adat, lagu, sejarah**; keyset cursor `(score, id)` |
| **F-09** | CMS admin (draft, review, verify, publish, archive, revisi live terpisah) | P0 | 1 | RBAC (`Editor`, `Reviewer`, `Admin`), *no self-approve*, wajib sumber |
| **F-10** | Halaman konten SSR ber-URL stabil | P0 | 1 | SEO, sitemap, Open Graph (anti-bocor media sensitif), JSON-LD |
| **F-11** | Mode fallback tanpa 3D (Peta 2D + Daftar Aksesibel) | P0 | 1 | Kesetaraan fungsional & WCAG 2.2 AA |
| **F-26** | Laporan koreksi pengunjung & antrean moderasi CMS | P0 | 1 | Validasi Zod, rate limit Redis, Turnstile/Altcha aksesibel, retensi PII 90 hari |
| **F-12** | Ulos & tenun adat (termasuk *Uis*, *Hiou*, *Oles*) | P1 | 2 | Terhubung ke adat & lokasi |
| **F-13** | Kuliner & minuman khas | P1 | 2 | Per puak dan lokasi |
| **F-14** | Wisata, tips, & rute tematik (`/v1/tourism`) | P1 | 2 | Terpisah dari `F-21` Tur Terpandu Peta |
| **F-15** | Tokoh penting | P1 | 2 | Terhubung ke sejarah & lokasi |
| **F-17** | Glosarium istilah adat | P1 | 2 | Istilah lokal per puak |
| **F-18** | Bahasa Indonesia & Inggris (`?lang=id\|en`) | P1 | 2 | Di Fase 1 `?lang=en` fallback aman ke `id` (`isFallbackLocale: true`); switcher UI rilis di Fase 2 |
| **F-27** | **Rumah Adat & Arsitektur Tradisional (`/v1/houses`)** | **P1** | **2** | Konten teks/foto di Fase 2 (*Ruma Bolon, Siwaluh Jabu, Sapo Jojong, Bagas Godang*); model `.glb` opsional di Fase 3 |
| **F-16** | Silsilah & pohon marga visual | P1 | 3 | Hanya tokoh sejarah/leluhur legendaris; mendukung akar tradisi per puak |
| **F-19** | Mode gelap & terang (Dark/Light Mode) | P1 | 3 | Token & warna puak Light/Dark disiapkan sejak Fase 0 |
| **F-20** | Kuis budaya | P1 | 3 | Soal edukatif bersumber; rate-limited |
| **F-21** | Tur terpandu di peta (`/v1/guided-tours`) | P1 | 3 | Berjalan di mode 3D maupun 2D/Daftar |
| **F-22** | Pengenalan Surat Batak & konverter teks ke aksara | P2 | 3 | Wajib 5 varian (`toba, karo, simalungun, pakpak, mandailing`), `U+1BF2/U+1BF3/U+1BE6` |
| **F-23** | Cek hubungan kekerabatan antar marga | P2 | 3 | Layanan Go rekursif + validasi narasumber adat |
| **F-24** | Galeri foto & video | P2 | 3 | Lisensi & atribusi per media |
| **F-25** | Audio ambience di peta | P2 | 3 | Opsional, mati default; tombol Mute HUD tampil mulai Fase 3 |

---

## 7. Persyaratan Fungsional & Kriteria Penerimaan (P0)

### 7.1 Peta 3D, Non-Toba di Fase 1, & Fallback (`F-01`, `F-02`, `F-03`, `F-11`)
- Transisi *fly-to* `< 2,0 detik` (atau `jumpTo()` `0ms`/fade `<= 150ms` saat `prefers-reduced-motion`).
- Dari beranda, pengguna mencapai halaman detail marga Toba dalam `<= 4 klik`.
- **Detektor Degradasi FPS:** Pemantauan `< 15 fps` selama `> 5 detik` kumulatif **hanya dihitung selama fase gerak aktif (`movestart` hingga `moveend`/`idle`)**, bukan saat peta diam dalam mode *on-demand repaint*. Jika terpicu atau WebGL gagal, tampilkan banner tawaran pindah ke Mode 2D/Ringan.
- **Perilaku Wilayah Non-Toba di MVP (Fase 1):** Mengklik wilayah Karo, Simalungun, Pakpak, Angkola, atau Mandailing pada Level 1 membuka panel Profil Puak (menampilkan istilah kekerabatan, aksara, rumah adat ringkas, tautan `/puak/:slug`, dan banner *"Eksplorasi hotspot mendetail menyusul di Fase 2"*) dengan layer filter hotspot non-aktif beserta keterangan informatif.
- **Landmark Lintas Puak:** **Danau Toba** (`is_cross_puak = true`) tampil di Level 0 sejak Fase 1; `GET /v1/places` mendukung `?include_cross_puak=true|false`. Pada Fase 1, `clan_puak` tetap diizinkan memuat relasi lintas puak yang sudah terverifikasi.

### 7.2 Konten Minimum MVP Toba, Lagu, & Pencarian (`F-04`–`F-08`)
- **Kuota Minimum Rilis MVP:** Minimal **5 hotspot terverifikasi** di Toba (Samosir/Pangururan-Tomok, Pusuk Buhit, Balige, Bakara, Tarutung) + landmark Danau Toba, **30 marga**, **10 adat/kekerabatan**, **10 lagu** (patuh hak cipta), **10 peristiwa sejarah**, dan **6 profil ringkas puak**.
- **Gating Hak Cipta `F-06`:** Jika `copyright_status = 'metadata_link_only'`, respons `GET /v1/songs/:slug` mengosongkan `lyrics_public` dan `media`, sedangkan `GET /v1/songs/:slug/lyrics` mengembalikan **`403 Forbidden`** (`copyright_restricted`). Pemutar audio wajib menyertakan transkrip/terjemahan dan tag `lang` BCP-47 daerah (`bbc`, `btx`, `bts`, `btd`, `btm`, `akb`).
- **Pencarian Global (`F-08`):** Waktu respons `<= 200ms (p95)` mencakup `place`, `puak`, `clan` (termasuk `aliases`), `custom`, `song`, dan `history_event`, dengan *keyset cursor* `(score DESC, content_id ASC)`.

### 7.3 Alur Editorial CMS, Revisi Live, & Koreksi (`F-09`, `F-26`)
- **RBAC:** `Editor` (buat/edit `draft` & buat draft revisi, submit review, upload media), `Reviewer` (verifikasi sumber/isi atau tolak dengan `review_note` wajib; **dilarang verifikasi** jika termasuk kontributor di `created_by`, `updated_by`, atau `content_revisions.changed_by`), `Admin` (`publish`, `archive`, `rollback`, kelola `/admin/users`, resolusi `correction_reports`).
- **Revisi Konten Live:** Mengedit entitas `published` wajib membuat baris baru di `content_revisions` (`status = 'draft'`) tanpa menimpa versi live. Publikasi revisi memperbarui tabel live secara atomik dan memicu `outbox_events` + `audit_logs`.
- **Re-publish Pasca-Takedown:** Konten yang di-`archived` wajib melewati `review` & `verify` ulang sebelum tayang kembali.
- **Laporan Koreksi (`F-26`):** `POST /v1/corrections` mewajibkan minimal salah satu `content_id` atau `place_id`, deskripsi 20–2000 karakter, validasi skema `https://` pada `reference_url`, rate limit `5 req / 10 menit / IP`, proteksi anti-bot aksesibel (Turnstile/Altcha), dan anonimisasi `reporter_email` otomatis 90 hari setelah tiket selesai (UU PDP No. 27/2022).

---

## 8. Arsitektur Sistem & Keamanan

```
[Browser: Next.js 15 (SSR/ISR) + MapLibre GL JS 3D + Roving HTML Pins]
        |
   CDN / Reverse Proxy (Serve *.pmtiles immutable langsung dari S3 + HTTP/HTML cache)
        |
   +----+-----------------------------------------+
   |                                              | (Static .pmtiles via Range requests)
[NestJS: Modular Monolith]                        v
 - Public API (/v1) & Admin CMS (/admin)    [S3 Public Clean Bucket]  <-- (Moved after scan)
 - PostGIS Geo & pg_trgm Search Queries           ^                           ^
 - JWT/TOTP MFA + RBAC + Presigned POST           |                           |
 - Transactional Outbox + Redis Cache       [Go Worker] <-- [S3 Quarantine Private Bucket]
        |                                    - ClamAV scan, libvips (EXIF strip + WebP/AVIF)
        +------> [PgBouncer] <---------------+ - Outbox -> search_documents & orphan cleanup
                     |                       *(Batch DEM/MVT terpisah: services/geodata-cli)*
          [PostgreSQL 16 + PostGIS 3.4]   [Redis 7 (Wajib)]
```

### 8.1 Kepemilikan Data, Sinkronisasi, & Invalidasi Cache
- **Alat Migrasi Tunggal:** **`golang-migrate`**, dijalankan **langsung ke PostgreSQL (bypass PgBouncer)** agar *advisory lock* sesi aman. Driver `pgx/v5` di Go Worker memakai `QueryExecModeExec` agar kompatibel dengan PgBouncer Transaction Mode.
- **Invalidasi Berantai Saat Publish/Archive/Rollback:**  
  `DB Commit (+ outbox_events) → Purge Key Redis → Next.js POST /api/revalidate (HMAC/Secret + Redis shared cache handler jika multi-replica) → CDN Cache Purge (URL/Tag sesuai provider CDN)`.
- **Peta Bounding Box & Cache:** `GET /v1/places?bbox=&zoom=` melakukan *snapping/quantization* koordinat ke grid tile sebelum menyentuh cache Redis.

### 8.2 Keamanan (Mengacu OWASP Top 10)
- **Presigned Upload + Karantina (`A03`, `A04`, `A05`, `A08`):** `POST /admin/media/presign` menerbitkan **Presigned POST Policy** ke **Bucket Karantina Private** dengan batas `content-length-range` (gambar `<= 10 MB`, audio `<= 30 MB`) dan whitelist MIME ketat (`image/jpeg`, `image/png`, `image/webp`, `image/avif`, `audio/mpeg`, `audio/ogg`, `audio/mp4`, `audio/wav`; **tolak `image/svg+xml` dan `text/html`**). `POST /admin/media/:id/confirm` memverifikasi kepemilikan (`uploaded_by = current_user.id`), mengecek objek S3, dan mengirim `media.scan_requested` ke `outbox_events`. Go Worker menjalankan ClamAV + cek *magic bytes* + `libvips` (`VIPS_BLOCK_UNTRUSTED=1`, strip EXIF/GPS, re-encode) sebelum memindahkan file bersih ke **Bucket Publik CDN** (`scan_status = 'clean'`).
- **Rich-Text TipTap Anti-XSS (`A03`):** Simpan konten rich-text sebagai **JSON AST tervalidasi Zod**, render via serializer komponen React (tanpa `dangerouslySetInnerHTML`), dan paksa skema `https://`/`http://` pada seluruh URL eksternal.
- **Auth, MFA, CSRF, & Audit (`A01`, `A02`, `A07`, `A09`):** `Argon2id`; access JWT `<= 15m`; `auth_refresh_tokens` untuk rotasi & deteksi reuse token; **TOTP MFA wajib** untuk `Admin`/`Reviewer` (guard memblokir rute `/admin/*` jika `mfa_enabled = false`, anti-replay kode di Redis); validasi `Origin` + double-submit CSRF pada `/v1/auth/refresh` & `/logout`; dan `REVOKE UPDATE, DELETE` pada `audit_logs`.

---

## 9. Model Data (PostgreSQL 16 + PostGIS 3.4)

Seluruh entitas publik (termasuk `puak` dan `places`) menjadi subtipe dari **`content_items`** dengan FK komposit `(id, content_type)` sehingga integritas referensial, verifikasi, sumber sitasi, revisi, media, koreksi, dan indeks pencarian berlaku menyeluruh.

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TYPE content_status AS ENUM ('draft', 'review', 'published', 'archived');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'disputed');
CREATE TYPE sensitivity_level AS ENUM ('public', 'culturally_sensitive', 'sacred_restricted');
CREATE TYPE content_entity_type AS ENUM (
  'puak', 'place', 'clan', 'custom', 'song', 'history_event', 'ulos', 'dish', 'tourism', 'figure', 'house'
);
CREATE TYPE song_copyright_status AS ENUM (
  'public_domain', 'traditional_ebt', 'licensed', 'metadata_link_only'
);

-- Pengguna, MFA, & Refresh Token Rotation
CREATE TABLE users (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 text UNIQUE NOT NULL,
  password_hash         text NOT NULL,
  full_name             text NOT NULL,
  role                  text NOT NULL CHECK (role IN ('editor', 'reviewer', 'admin')),
  mfa_enabled           boolean NOT NULL DEFAULT false,
  failed_login_attempts integer NOT NULL DEFAULT 0,
  locked_until          timestamptz,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_mfa (
  user_id                uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  totp_secret_enc        text NOT NULL,
  recovery_codes_hash    jsonb NOT NULL DEFAULT '[]',
  verified_at            timestamptz
);

CREATE TABLE auth_refresh_tokens (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id       uuid NOT NULL,
  token_hash      text UNIQUE NOT NULL,
  expires_at      timestamptz NOT NULL,
  revoked_at      timestamptz,
  replaced_by_id  uuid REFERENCES auth_refresh_tokens(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_refresh_user_idx ON auth_refresh_tokens (user_id, expires_at);

-- Supertype Induk Seluruh Entitas Publik (termasuk Puak & Places)
CREATE TABLE content_items (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type         content_entity_type NOT NULL,
  slug                 text UNIQUE NOT NULL,
  status               content_status NOT NULL DEFAULT 'draft',
  verification_status  verification_status NOT NULL DEFAULT 'unverified',
  sensitivity          sensitivity_level NOT NULL DEFAULT 'public',
  sensitivity_notice   jsonb,
  verified_by_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  expert_verifier_name text,
  verified_at          timestamptz,
  published_at         timestamptz,
  created_by           uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by           uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, content_type),
  CHECK (status <> 'published' OR verification_status = 'verified')
);
CREATE INDEX content_items_pub_type_idx ON content_items (content_type, published_at DESC, id) WHERE status = 'published';
CREATE INDEX content_items_cms_queue_idx ON content_items (status, verification_status, updated_at DESC);

-- Media (Bucket Karantina -> Clean CDN)
CREATE TABLE media (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  object_key             text UNIQUE NOT NULL,
  mime_type              text NOT NULL CHECK (mime_type IN (
    'image/jpeg','image/png','image/webp','image/avif',
    'audio/mpeg','audio/ogg','audio/mp4','audio/wav'
  )),
  size_bytes             bigint NOT NULL CHECK (size_bytes > 0),
  sha256                 text,
  scan_status            text NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending','clean','rejected')),
  is_sensitive           boolean NOT NULL DEFAULT false,
  license_type           text NOT NULL CHECK (license_type IN ('own','written_permission','cc_by','cc_by_sa','public_domain')),
  attribution            text NOT NULL,
  license_url            text,
  written_permission_ref text,
  license_expires_at     date,
  uploaded_by            uuid REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at           timestamptz,
  expires_at             timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at             timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_pending_scan_idx ON media (created_at) WHERE scan_status = 'pending';
CREATE INDEX media_orphan_expire_idx ON media (expires_at) WHERE confirmed_at IS NULL;

CREATE TABLE content_media (
  content_id   uuid REFERENCES content_items(id) ON DELETE CASCADE,
  media_id     uuid REFERENCES media(id) ON DELETE RESTRICT,
  role         text NOT NULL DEFAULT 'gallery' CHECK (role IN ('cover','gallery','audio')),
  caption      jsonb,
  sort_order   integer NOT NULL DEFAULT 0,
  PRIMARY KEY (content_id, media_id, role)
);
CREATE INDEX content_media_media_idx ON content_media (media_id);

-- Profil & Batas 6 Puak (Subtipe content_items)
CREATE TABLE puak (
  id              uuid PRIMARY KEY,
  content_type    content_entity_type NOT NULL DEFAULT 'puak' CHECK (content_type = 'puak'),
  name            jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND length(trim(coalesce(name->>'id',''))) > 0),
  clan_term       jsonb NOT NULL DEFAULT '{"id":"Marga","en":"Clan"}',
  kinship_system  jsonb,
  script_variant  text NOT NULL CHECK (script_variant IN ('toba','karo','simalungun','pakpak','mandailing')),
  script_label    jsonb NOT NULL,
  summary         jsonb,
  boundary        geometry(MultiPolygon, 4326),
  color_light_hex text NOT NULL CHECK (color_light_hex ~ '^#[0-9A-Fa-f]{6}$'),
  color_dark_hex  text NOT NULL CHECK (color_dark_hex ~ '^#[0-9A-Fa-f]{6}$'),
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX puak_boundary_gix ON puak USING gist (boundary);

-- Lokasi / Hotspot (Subtipe content_items, mendukung zona irisan puak via place_puak)
CREATE TABLE places (
  id            uuid PRIMARY KEY,
  content_type  content_entity_type NOT NULL DEFAULT 'place' CHECK (content_type = 'place'),
  name          jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object' AND length(trim(coalesce(name->>'id',''))) > 0),
  kind          text NOT NULL CHECK (kind IN ('natural','historic','village','heritage_building','city','hub')),
  is_cross_puak boolean NOT NULL DEFAULT false,
  location      geometry(Point, 4326) NOT NULL,
  elevation_m   integer CHECK (elevation_m IS NULL OR elevation_m BETWEEN -100 AND 5000),
  description   jsonb,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX places_location_gix ON places USING gist (location);

CREATE TABLE place_puak (
  place_id   uuid REFERENCES places(id) ON DELETE CASCADE,
  puak_id    uuid REFERENCES puak(id) ON DELETE RESTRICT,
  is_primary boolean NOT NULL DEFAULT false,
  PRIMARY KEY (place_id, puak_id)
);
CREATE INDEX place_puak_puak_idx ON place_puak (puak_id);

-- Marga / Merga
CREATE TABLE clans (
  id           uuid PRIMARY KEY,
  content_type content_entity_type NOT NULL DEFAULT 'clan' CHECK (content_type = 'clan'),
  name         text NOT NULL,
  aliases      text[] NOT NULL DEFAULT '{}',
  origin_story jsonb,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX clans_name_trgm ON clans USING gin (name gin_trgm_ops);
CREATE INDEX clans_aliases_gin ON clans USING gin (aliases);
CREATE INDEX clans_initial_idx ON clans ((upper(left(name, 1))));

CREATE TABLE clan_puak (
  clan_id   uuid REFERENCES clans(id) ON DELETE CASCADE,
  puak_id   uuid REFERENCES puak(id) ON DELETE RESTRICT,
  is_origin boolean NOT NULL DEFAULT false,
  PRIMARY KEY (clan_id, puak_id)
);
CREATE INDEX clan_puak_puak_idx ON clan_puak (puak_id);

CREATE TABLE clan_relations (
  parent_id uuid REFERENCES clans(id) ON DELETE CASCADE,
  child_id  uuid REFERENCES clans(id) ON DELETE CASCADE,
  relation  text NOT NULL CHECK (relation IN ('descendant', 'rumpun', 'sibling')),
  PRIMARY KEY (parent_id, child_id, relation),
  CHECK (parent_id <> child_id),
  CHECK (relation NOT IN ('sibling','rumpun') OR parent_id < child_id)
);
CREATE INDEX clan_relations_child_idx ON clan_relations (child_id);

CREATE OR REPLACE FUNCTION prevent_clan_cycle() RETURNS trigger AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('clan_relations_graph'));
  IF NEW.relation = 'descendant' AND EXISTS (
    WITH RECURSIVE anc AS (
      SELECT parent_id AS id FROM clan_relations
      WHERE child_id = NEW.parent_id AND relation = 'descendant'
      UNION
      SELECT cr.parent_id FROM clan_relations cr
      JOIN anc ON cr.child_id = anc.id
      WHERE cr.relation = 'descendant'
    )
    SELECT 1 FROM anc WHERE id = NEW.child_id
  ) THEN
    RAISE EXCEPTION 'Cycle detected in clan_relations for % -> %', NEW.parent_id, NEW.child_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_clan_cycle
BEFORE INSERT OR UPDATE ON clan_relations
FOR EACH ROW EXECUTE FUNCTION prevent_clan_cycle();

CREATE TABLE clan_places (
  clan_id  uuid REFERENCES clans(id) ON DELETE CASCADE,
  place_id uuid REFERENCES places(id) ON DELETE CASCADE,
  role     text NOT NULL CHECK (role IN ('origin', 'settlement')),
  PRIMARY KEY (clan_id, place_id, role)
);
CREATE INDEX clan_places_place_idx ON clan_places (place_id);

-- Adat & Variasi Terpisah per Puak/Marga
CREATE TABLE customs (
  id            uuid PRIMARY KEY,
  content_type  content_entity_type NOT NULL DEFAULT 'custom' CHECK (content_type = 'custom'),
  puak_id       uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  clan_id       uuid REFERENCES clans(id) ON DELETE SET NULL,
  variant_of_id uuid REFERENCES customs(id) ON DELETE SET NULL CHECK (variant_of_id <> id),
  category      text NOT NULL CHECK (category IN ('pernikahan','kelahiran','kematian','pesta','kekerabatan')),
  title         jsonb NOT NULL CHECK (jsonb_typeof(title) = 'object' AND length(trim(coalesce(title->>'id',''))) > 0),
  body          jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE
);
CREATE INDEX customs_puak_cat_idx ON customs (puak_id, category);
CREATE INDEX customs_clan_idx ON customs (clan_id) WHERE clan_id IS NOT NULL;

-- Lagu & Audit UU Hak Cipta No. 28/2014
CREATE TABLE songs (
  id                  uuid PRIMARY KEY,
  content_type        content_entity_type NOT NULL DEFAULT 'song' CHECK (content_type = 'song'),
  title               text NOT NULL,
  puak_id             uuid NOT NULL REFERENCES puak(id) ON DELETE RESTRICT,
  composer            text,
  composer_death_year integer CHECK (composer_death_year IS NULL OR composer_death_year BETWEEN 1800 AND 2100),
  lyricist            text,
  lyricist_death_year integer CHECK (lyricist_death_year IS NULL OR lyricist_death_year BETWEEN 1800 AND 2100),
  year                integer CHECK (year IS NULL OR year BETWEEN 1800 AND 2100),
  recording_year      integer CHECK (recording_year IS NULL OR recording_year BETWEEN 1900 AND 2100),
  copyright_status    song_copyright_status NOT NULL DEFAULT 'metadata_link_only',
  rights_holder       text,
  official_url        text,
  description         jsonb,
  lyrics_public       jsonb,
  media_id            uuid REFERENCES media(id) ON DELETE SET NULL,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE,
  CHECK (copyright_status <> 'metadata_link_only' OR (lyrics_public IS NULL AND media_id IS NULL))
);
CREATE INDEX songs_puak_idx ON songs (puak_id);
CREATE INDEX songs_media_idx ON songs (media_id) WHERE media_id IS NOT NULL;

-- Sejarah & Linimasa
CREATE TABLE history_events (
  id           uuid PRIMARY KEY,
  content_type content_entity_type NOT NULL DEFAULT 'history_event' CHECK (content_type = 'history_event'),
  puak_id      uuid REFERENCES puak(id) ON DELETE RESTRICT,
  title        jsonb NOT NULL CHECK (jsonb_typeof(title) = 'object' AND length(trim(coalesce(title->>'id',''))) > 0),
  body         jsonb NOT NULL CHECK (jsonb_typeof(body) = 'object'),
  event_date   date,
  year_start   integer,
  year_end     integer,
  era_label    jsonb,
  FOREIGN KEY (id, content_type) REFERENCES content_items(id, content_type) ON DELETE CASCADE,
  CHECK (year_start IS NULL OR year_end IS NULL OR year_start <= year_end)
);
CREATE INDEX history_events_puak_idx ON history_events (puak_id);
CREATE INDEX history_events_chrono_idx ON history_events (COALESCE(year_start, EXTRACT(YEAR FROM event_date)::integer), event_date);

-- Sumber Sitasi & Tautan Lokasi <-> Konten
CREATE TABLE content_sources (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  citation   text NOT NULL,
  url        text,
  author     text,
  year       integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE content_source_links (
  content_id uuid REFERENCES content_items(id) ON DELETE CASCADE,
  source_id  uuid REFERENCES content_sources(id) ON DELETE RESTRICT,
  PRIMARY KEY (content_id, source_id)
);
CREATE INDEX content_source_links_source_idx ON content_source_links (source_id);

CREATE TABLE place_content (
  place_id   uuid REFERENCES places(id) ON DELETE CASCADE,
  content_id uuid REFERENCES content_items(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (place_id, content_id)
);
CREATE INDEX place_content_content_idx ON place_content (content_id);
CREATE INDEX place_content_place_sort_idx ON place_content (place_id, sort_order, content_id);

-- Revisi Editorial (Mendukung Draft Revisi Terpisah untuk Konten Live)
CREATE TABLE content_revisions (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id           uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  version              integer NOT NULL,
  parent_revision_id   uuid REFERENCES content_revisions(id) ON DELETE SET NULL,
  status               text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','verified','rejected','published','superseded')),
  verification_status  verification_status NOT NULL DEFAULT 'unverified',
  verified_by_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  expert_verifier_name text,
  verified_at          timestamptz,
  payload_snapshot     jsonb NOT NULL,
  review_note          text,
  changed_by           uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_id, version)
);
CREATE UNIQUE INDEX content_revisions_active_uidx ON content_revisions (content_id) WHERE status IN ('draft','review','verified');
CREATE INDEX content_revisions_changed_by_idx ON content_revisions (changed_by);

-- Laporan Koreksi Pengunjung (F-26)
CREATE TABLE correction_reports (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id      uuid REFERENCES content_items(id) ON DELETE SET NULL,
  place_id        uuid REFERENCES places(id) ON DELETE SET NULL,
  category        text NOT NULL CHECK (category IN ('fakta_adat','marga_silsilah','lokasi','hak_cipta','konten_sakral','lainnya')),
  description     text NOT NULL CHECK (char_length(description) BETWEEN 20 AND 2000),
  reference_url   text,
  reporter_email  text,
  status          text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','resolved','rejected')),
  resolution_note text,
  resolved_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  resolved_at     timestamptz,
  CHECK (content_id IS NOT NULL OR place_id IS NOT NULL)
);
CREATE INDEX correction_reports_status_idx ON correction_reports (status, created_at);
CREATE INDEX correction_reports_content_idx ON correction_reports (content_id) WHERE content_id IS NOT NULL;
CREATE INDEX correction_reports_place_idx ON correction_reports (place_id) WHERE place_id IS NOT NULL;
CREATE INDEX correction_reports_resolved_by_idx ON correction_reports (resolved_by) WHERE resolved_by IS NOT NULL;

-- Indeks Pencarian Global (Diisi Go Worker dengan unaccent + 'simple' dict)
CREATE TABLE search_documents (
  content_id    uuid REFERENCES content_items(id) ON DELETE CASCADE,
  locale        text NOT NULL CHECK (locale IN ('id','en')),
  content_type  content_entity_type NOT NULL,
  status        content_status NOT NULL,
  sensitivity   sensitivity_level NOT NULL DEFAULT 'public',
  title         text NOT NULL,
  aliases_text  text NOT NULL DEFAULT '',
  body_plain    text NOT NULL DEFAULT '',
  puak_ids      uuid[] NOT NULL DEFAULT '{}',
  location      geometry(Point, 4326),
  search_vector tsvector NOT NULL,
  PRIMARY KEY (content_id, locale)
);
CREATE INDEX search_docs_pub_vec_gin ON search_documents USING gin (search_vector) WHERE status = 'published';
CREATE INDEX search_docs_pub_title_trgm ON search_documents USING gin (title gin_trgm_ops) WHERE status = 'published';
CREATE INDEX search_docs_pub_aliases_trgm ON search_documents USING gin (aliases_text gin_trgm_ops) WHERE status = 'published';
CREATE INDEX search_docs_pub_puak_gin ON search_documents USING gin (puak_ids) WHERE status = 'published';

-- Transactional Outbox + DLQ
CREATE TABLE outbox_events (
  id               bigserial PRIMARY KEY,
  aggregate_id     uuid NOT NULL,
  event_type       text NOT NULL,
  payload          jsonb NOT NULL,
  attempts         integer NOT NULL DEFAULT 0,
  next_retry_at    timestamptz NOT NULL DEFAULT now(),
  last_error       text,
  processed_at     timestamptz,
  dead_lettered_at timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outbox_poll_idx ON outbox_events (next_retry_at) WHERE processed_at IS NULL AND dead_lettered_at IS NULL;
CREATE INDEX outbox_aggregate_idx ON outbox_events (aggregate_id);
CREATE INDEX outbox_prune_idx ON outbox_events (processed_at) WHERE processed_at IS NOT NULL;

-- Audit Logs (REVOKE UPDATE, DELETE pada role aplikasi)
CREATE TABLE audit_logs (
  id          bigserial PRIMARY KEY,
  actor_id    uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_role  text,
  action      text NOT NULL,
  target_type text,
  target_id   uuid,
  ip_address  inet,
  user_agent  text,
  request_id  text,
  meta        jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at DESC);
CREATE INDEX audit_logs_actor_idx ON audit_logs (actor_id, created_at DESC);
CREATE INDEX audit_logs_target_idx ON audit_logs (target_id, created_at DESC) WHERE target_id IS NOT NULL;
```

*Tabel tambahan Fase 2–3 mengikuti pola subtipe `content_items`:* `ulos`, `dishes`, `tourism_routes`, `figures`, `houses`, `glossary_terms`, `guided_tours` + `guided_tour_stops`, dan `quiz_questions` + `quiz_options`.

---

## 10. Rancangan API

Seluruh endpoint publik mendukung `?lang=id|en` (default `id`, respons menyertakan `locale` & `isFallbackLocale`, header `Vary: Accept-Language`), mengunci `status = 'published'`, format error seragam **RFC 7807**, OpenAPI 3.1, dan `ETag` (kecuali `/v1/auth/*` yang wajib `Cache-Control: no-store`).

### Publik (NestJS — `/v1`)
- **Auth & MFA:** `POST /v1/auth/login`, `POST /v1/auth/refresh`, `POST /v1/auth/logout`, `GET /v1/auth/me`, `POST /v1/auth/mfa/setup`, `POST /v1/auth/mfa/verify`, `POST /v1/auth/mfa/recovery`
- **Peta & Wilayah:**
  - `GET /v1/puak` dan `GET /v1/puak/:slug`
  - `GET /v1/places?bbox=&zoom=&layers=&puak=&include_cross_puak=` *(quantized tile/grid cache, bukan cursor)*
  - `GET /v1/places/:slug` dan `GET /v1/places/:slug/content?type=&cursor=`
- **Entitas Budaya (Daftar + Detail SSR `/:slug`):**
  - `GET /v1/clans?puak=&q=&initial=&cursor=`, `GET /v1/clans/:slug`, `GET /v1/clans/:slug/tree` `[Fase 3]`
  - `GET /v1/customs?puak=&category=&cursor=` dan `GET /v1/customs/:slug`
  - `GET /v1/songs?puak=&cursor=`, `GET /v1/songs/:slug`, dan `GET /v1/songs/:slug/lyrics` *(403 jika `metadata_link_only`)*
  - `GET /v1/history?puak=&cursor=` dan `GET /v1/history/:slug`
  - `[Fase 2]` `/v1/ulos`, `/v1/dishes`, `/v1/tourism`, `/v1/figures`, `/v1/houses`, `/v1/glossary` (masing-masing daftar + `/:slug`)
  - `[Fase 3]` `GET /v1/guided-tours`, `GET /v1/guided-tours/:slug`, `GET /v1/quiz` *(tanpa kunci jawaban)*, `POST /v1/quiz/answers` *(rate-limited)*
- **Pencarian & Koreksi:**
  - `GET /v1/search?q=&type=&puak=&cursor=` *(keyset cursor `(score DESC, content_id ASC)`)*
  - `POST /v1/corrections` *(rate-limited + Turnstile/Altcha)*

### Admin / CMS (NestJS — `/admin`, wajib JWT + RBAC + MFA aktif untuk Admin/Reviewer)
- CRUD entitas konten, `puak`, `places` (+ relasi `place_puak` & `place_content`), `content_sources`, dan `users` (`/admin/users`).
- **Transisi Konten Baru:** `POST /admin/content/:id/{submit-review,verify,reject,publish,archive}`
- **Alur Revisi Konten Live:** `GET /admin/content/:id/revisions`, `POST /admin/content/:id/revisions`, `PATCH /admin/content/:id/revisions/:revId`, `POST /admin/content/:id/revisions/:revId/{submit-review,verify,reject,publish}`, `POST /admin/content/:id/rollback/:revId`
- **Media, Koreksi, & Audit:** `POST /admin/media/presign` (Presigned POST ke Quarantine Bucket), `POST /admin/media/:id/confirm`, `GET /admin/corrections`, `PATCH /admin/corrections/:id`, `GET /admin/audit-logs`

### Statis CDN, Next.js Internal, & Go
- **Terrain & Vector Tiles (Langsung S3 + CDN Immutable, CORS `Range`/`If-Match`):**
  - `pmtiles://https://cdn.tanahbatak.../tiles/sumut-terrain.<hash>.pmtiles`
  - `pmtiles://https://cdn.tanahbatak.../tiles/puak-boundaries.<hash>.pmtiles`
  - `pmtiles://https://cdn.tanahbatak.../tiles/protomaps-sumut.<hash>.pmtiles`
- **Next.js Internal:** `POST /api/revalidate` *(HMAC/Bearer secret)*
- **Go Worker & Fase 3 Layanan Lanjutan:** Dipicu via `outbox_events` / CLI untuk `search_documents` & media di Fase 1–2; endpoint `POST /internal/kinship/relation` & `POST /internal/script/convert?variant=` pada Fase 3.

---

## 11. Persyaratan Non-Fungsional

- **Performa & Core Web Vitals:** Halaman SSR & shell `/peta` (`AVIF` boot poster): **`LCP <= 2,5s`** (4G), **`INP <= 200ms`**, **`CLS <= 0,1`**; adegan MapLibre `>= 30 fps` di Android RAM 4 GB (on-demand repaint, `devicePixelRatio <= 2.0`); JS core `< 200 KB` gzipped, MapLibre `< 300 KB` gzipped, terrain awal `< 500 KB`.
- **SEO & Aksesibilitas:** SSR/ISR penuh, `sitemap.xml`, Open Graph (anti-bocor media sensitif), JSON-LD, WCAG 2.2 AA menyeluruh termasuk Mode 2D/Daftar.
- **Keamanan, Privasi, & Keandalan:** OWASP Top 10, analitik bebas PII/cookie, tanpa silsilah orang hidup, backup harian + WAL (`RPO <= 24h` atau `<= 15m`, `RTO <= 2h`, *restore drill* kuartalan).

---

## 12. Konten, Hak Cipta, dan Etika Budaya

Mengacu pada standar operasional di [CMS-EDITORIAL-AND-CULTURAL-GUIDE.md](./CMS-EDITORIAL-AND-CULTURAL-GUIDE.md) (UU Hak Cipta No. 28/2014 Pasal 12, 23–25, 38, 58, 63; UU PDP No. 27/2022; konsultasi konten sakral *Ugamo Malim/Parmalim, Mangokal Holi, Erpangir Ku Lau, Pustaha Laklak*; serta SOP triase koreksi).

---

## 13. Fase Pengerjaan & Kriteria Selesai

| Fase | Ruang Lingkup | Kriteria Selesai |
|---|---|---|
| **0. Discovery & Spike** | REA selesai; spike MapLibre 3D + Terrarium Lossless `.pmtiles` Toba; skema SQL & `golang-migrate`; verifikasi lisensi DEM & draft poligon `puak.boundary` (kecamatan BPS); token WCAG AA Light/Dark | Prototipe MapLibre 3D Toba `>= 30 fps` di perangkat uji; skema SQL & migrasi awal lolos uji; lisensi DEM terverifikasi |
| **1. MVP (Fokus Toba + Kerangka 6 Puak)** | NestJS Monolith + Go Worker + PostGIS/PgBouncer + Redis + S3 Karantina/Publik + ClamAV; Peta 3D 6 batas puak; konten MVP Toba sesuai kuota Sec. 7.2; `F-01`–`F-11` + `F-26` | Alur Toba `<= 4 klik`; `100%` konten tayang `verified`; fallback 2D/Daftar lulus audit axe/WCAG 2.2 AA; `LCP <= 2,5s` |
| **2. Konten Penuh & Ekspansi** | Konten terverifikasi **Karo, Simalungun, Pakpak, Angkola, Mandailing**; `F-12`–`F-15`, `F-17`, `F-18` (EN), `F-27` (Rumah Adat) | 6 puak terverifikasi penuh; tab ekspansi aktif; i18n EN tersedia |
| **3. Fitur Lanjutan** | `F-16`, `F-19`, `F-20`, `F-21`, `F-22`–`F-25` | Fitur P1 selesai; 5 varian Surat Batak & kalkulator kekerabatan tervalidasi narasumber |
| **4. Hardening & Peluncuran** | Uji beban (`500 concurrent users` / `100 RPS` `/v1/*`, `p95 < 250ms`, `0%` error); audit OWASP & pentest dasar; audit WCAG 2.2 AA penuh; OTel & *restore drill* | Lulus seluruh checklist rilis & *restore drill* |

---

## 14. Metrik Keberhasilan

| Kategori | Metrik | Target v1 |
|---|---|---|
| **Keterlibatan Peta** | Sesi yang membuka `>= 2` hotspot / rata-rata hotspot per sesi | `>= 40%` / `>= 2,5` |
| **Tur Terpandu (`F-21`)** | Tingkat penyelesaian tur (Fase 3) | `>= 50%` |
| **Kualitas & Etika** | Konten `published` berstatus `verified` + minimal 1 sumber | `100%` |
| **Kualitas & Etika** | SLA triase / penyelesaian laporan koreksi (`F-26`) | `<= 3 hari kerja` / `<= 7 hari kerja` |
| **Teknis (RUM bebas PII)** | LCP / INP / CLS (4G) & FPS gerak aktif 3D (Android 4 GB) | `<= 2,5s` / `<= 200ms` / `<= 0,1` / `>= 30 fps` |

---

## 15. Risiko dan Mitigasi

- **Performa 3D & Bias Kanopi DEM:** Tile `.pmtiles` Lossless WebP `z6–z12`, evaluasi FABDEM, *on-demand repaint*, fallback 2D/Daftar.
- **Polemik Adat / Toba-sentrisme:** Istilah lokal per puak (`clan_term`), variasi terpisah (`customs`), `place_puak` M:N, jalur koreksi `F-26`.
- **Hak Cipta & Privasi:** Audit tahun wafat/rekaman di `songs`, gating DB, anonimisasi email pelapor 90 hari.
- **Keamanan Upload & Revisi Live:** Presigned POST ke Bucket Karantina + ClamAV + `libvips`, `content_revisions` terpisah, *no self-approve*.

---

## 16. Pertanyaan Terbuka (Fase 0–1)

| # | Pertanyaan | Pemilik | Tenggat |
|---|---|---|---|
| 1 | *(Tertutup)* Frontend: **Next.js 15 + MapLibre GL JS 3D**; Alat Migrasi: **`golang-migrate`**; Tile: **`.pmtiles` Lossless WebP `512×512`** | Tech Lead | Selesai (v0.3) |
| 2 | Daftar resmi narasumber & reviewer adat untuk 6 puak | Product / Tim Konten | Akhir Fase 0 |
| 3 | Target hosting, CDN (dukungan `Range` + purge strategy), & anggaran bulanan | Tech Lead / Owner | Akhir Fase 0 |
| 4 | Keputusan final pemakaian FABDEM vs Copernicus GLO-30 pasca-spike terrain Bukit Barisan | Geodata / Tech Lead | Akhir Fase 0 |

---

## Lampiran A & B
- **Lampiran A:** Ringkasan dan detail lengkap REA `danielyesung.com` tersedia di [rea-danielyesung-report.md](./rea-danielyesung-report.md).
- **Lampiran B:** Katalog lengkap kandidat hotspot awal 6 puak + landmark lintas puak (Danau Toba & Barus) beserta koordinat WGS84 terverifikasi tersedia di [RESEARCH-BATAK-MAP-GEODATA.md](./RESEARCH-BATAK-MAP-GEODATA.md) Bagian 3.
