# Laporan Analisis Referensi (REA) — `danielyesung.com` & Rekomendasi Engine 3D Tanah Batak

- **Tanggal Analisis:** 2 Desember 2026
- **Target Referensi:** `https://www.danielyesung.com/?ref=onepagelove` (Lampiran A PRD Tanah Batak)
- **Metode & Bukti:**
  1. **REA Browser Scenario (`capture_browser_scenario` + `inspect_analysis_view`):** Pengambilan DOM lengkap (`40.429` bytes), *accessibility tree* (`1.140` bytes di root + `2.355` bytes di `/about`), dan `82` transaksi jaringan (mode normal & `prefers-reduced-motion: reduce`).
  2. **Inspeksi Visual Desktop & Mobile (`browser` subagent):** Penelusuran alur awal hingga akhir pada viewport desktop dan mobile (`390×844`), verifikasi drawer/bottom sheet, dan verifikasi tangkapan layar akhir.
  3. **Catatan Keterbatasan Pengukuran:** Lingkungan sandbox browser memblokir `page.evaluate()`, sehingga metrik FPS runtime via `requestAnimationFrame` dan pembacaan `transferSize` JS in-page tidak diukur langsung; seluruh temuan di bawah ini bersumber dari DOM tercapture, transaksi jaringan REA, header HTTP, dan pengamatan visual langsung.
- **Batasan Etika:** Analisis ini semata untuk inspirasi pola interaksi, arsitektur pemuatan aset, dan aksesibilitas. Tidak ada kode, aset 3D, atau desain milik referensi yang disalin.

---

## 1. Identifikasi Teknologi Frontend & Struktur Adegan

Berdasarkan DOM `<head>`, respons HTTP, dan transaksi jaringan yang terekam oleh REA:

| Komponen | Temuan Teramati di Referensi | Catatan Teknis |
|---|---|---|
| **Arsitektur App** | SPA React/Vite (`<div id="root">`, bundle `/assets/index-B1ggT0Ew.js`, `App-CDAihFtc.js`, `Case-Vkew1ZtL.js`, `index-BLJI4Asu.css`) di-host di Vercel (`content-encoding: br`, `immutable` cache) | Tidak memakai SSR (`nextDataCount: 0`); halaman teks ringan dipisahkan ke rute `/about` & `/work`. |
| **Engine 3D & Fisika** | Satu `<canvas>` WebGL2 full-viewport + `/assets/rapier-Dl0GQskJ.wasm` (`rapier-HkLkGN1N.js`) + `55+` aset `.glb` (`model/gltf-binary`) | Bangunan dibuat via skrip Python untuk Blender (dinyatakan di halaman `/about`). Memakai Rapier physics WASM untuk pergerakan avatar & interaksi dunia. |
| **Boot & Preloader** | Inline script di `<head>` mendeteksi `webgl2` + langsung melepas probe via `WEBGL_lose_context`; preloading `/boot/clay.avif`, `/boot/world.avif`, `rapier.wasm`, dan `.glb` pulau pertama (Seoul) | Jika WebGL2 tidak tersedia, `window.__mode` otomatis beralih ke `'pages'` (halaman biasa) sebelum bundle 3D dimuat. |
| **Overlay & Marker** | Seluruh pin dan label menggunakan elemen HTML `<button>` sejati di dalam `<div class="marker-anchor">` berposisi `transform: translate3d(...)` | Pin memiliki kelas `.stop-pin` (dengan `.nolabel` saat zoom jauh) dan `.memory-mark`, terpisah dari kanvas WebGL sehingga terbaca keyboard & screen reader. |
| **Tipografi & Warna** | `Figtree` (Google Fonts) + `Pretendard Variable` (jsDelivr); palet kartu kertas krem (`#fbf7f0d1`, `theme-color: #e9dcc8`), teks cokelat arang gelap, aksen merah terakota (`#b8432f`) | Latar langit/air bertransisi antar pulau/waktu (Seoul hangat, Seattle hujan/mendung, Austin senja, NYC malam). |
| **Audio** | `18+` file `.mp3` (`1.680` B – `65.472` B), termasuk ambient per kota (`48.720` B) dan SFX interaksi | Tombol `"Mute sound"` berstatus `[pressed]` (mati secara default) sejak awal. |
| **Deep Link & Panel** | Rute `/?open=<id>` diubah ke `/#<id>`; drawer samping kanan (`--panel-w: 420px`) di desktop berubah menjadi *bottom sheet* di mobile (`390×844`) | Di mobile, *bottom sheet* menyisakan ~250px area atas agar adegan 3D tetap terlihat; tombol Mute pindah ke tumpukan kontrol kanan-bawah. |

---

## 2. Alur Interaksi & Aksesibilitas yang Teramati

1. **Alur Pembuka (Boot → Modal Welcome → Eksplorasi):**
   - Saat memuat, pengguna melihat render clay pre-rendered (`boot/clay.avif` → `boot/world.avif`) yang terisi warna secara bertahap seiring progres unduhan aset kota pertama (`Loading Seattle`, dst.).
   - Setelah dunia siap, muncul dialog pembuka dengan 3 pilihan jelas (*Hear it from me*, *Look around*, *See my work*).
2. **Navigasi Spasial & Alternatif Non-Drag:**
   - Selain drag/klik pada kanvas, tersedia tombol kontrol kamera persisten: **Zoom in (`+`)**, **Zoom out (`-`)**, **See the whole world** (overview seluruh pulau), dan **Back to Daniel** (reset fokus).
   - Terdapat tombol bantuan **`How to explore` (`?`)** dan fitur koleksi/progres (**`Passport 0/14`**).
3. **Aksesibilitas (WCAG 2.2):**
   - Pada inspeksi *accessibility tree* saat dunia aktif, seluruh hotspot dapat dicapai dengan tombol `Tab` (`35` elemen tabbable terdeteksi) dan memiliki `aria-label` deskriptif (mis. `"A memory: Where I was born"`, `"Work: NerdWallet"`).
   - Terdapat aturan `@media (prefers-reduced-motion: reduce)` pada CSS boot untuk mematikan animasi skala/transisi pembuka.
   - **Kelemahan yang ditemukan:** `<canvas>` tidak memiliki `role`/`aria-label` ringkas, dan pada uji wheel sintetis di area tertentu zoom mouse wheel terasa kurang responsif dibanding tombol `+`/`-`.

---

## 3. Pola untuk Diadaptasi vs Dihindari pada Tanah Batak

### Pola yang Layak Diadaptasi
1. **Boot Poster Pre-rendered (`AVIF/WebP`) + Progressive Loading:** Menampilkan ilustrasi relief Danau Toba ringan sebagai elemen LCP awal (`< 2,5s`) selagi aset peta 3D dimuat di latar belakang.
2. **WebGL2 Capability Gate di `<head>` (`world` vs `pages`):** Cek `getContext('webgl2')` sejak awal (dan segera panggil `WEBGL_lose_context` pada canvas probe) agar perangkat non-WebGL langsung masuk ke mode 2D/daftar tanpa layar macet.
3. **Projected HTML `<button>` Markers di atas Kanvas:** Jangan menggambar label/pin hanya di dalam shader/tekstur WebGL. Gunakan elemen HTML `<button>` tersinkronisasi `translate3d(...)` dengan `aria-label` lengkap dan sembunyikan label teks saat zoom jauh (`.nolabel`) untuk mencegah tumpang tindih di kawasan padat seperti Danau Toba.
4. **Kontrol Kamera Persisten & Tombol Bantuan (`?`):** Sediakan tombol `+`, `-`, `Reset Overview`, `Mode 2D/Daftar`, dan `Mute` (`aria-pressed="true"` default) yang mudah dijangkau keyboard dan satu ketukan (*WCAG 2.2 SC 2.5.7*).
5. **Pola Drawer (Desktop) ↔ Bottom Sheet (Mobile):** Panel konten samping (`~420px`) di desktop menjadi *bottom sheet* dengan *drag handle* di mobile yang menyisakan area peta di bagian atas, serta merelokasi kontrol HUD agar tidak menabrak header.
6. **Rute Konten Teks Terpisah:** Menyediakan halaman teks/editorial biasa yang utuh bagi pencari informasi cepat, pembaca layar, dan mesin pencari.

### Pola yang Harus Dihindari
1. **SPA Murni tanpa SSR & Hash Deep-Link (`/#id`):** Tanah Batak membutuhkan SEO (`F-10`) untuk marga, adat, puak, dan sejarah; gunakan **Next.js SSR/ISR** dengan URL kanonik (`/puak/:slug`, `/places/:slug`, `/clans/:slug`) dan query state peta (`/peta?puak=...&place=...&tab=...`).
2. **Physics Engine (`rapier.wasm`) & Kontrol Avatar (`WASD`):** Menambah ukuran bundle WASM, membebani CPU ponsel Android menengah, dan tidak relevan untuk eksplorasi geografi Sumatera Utara.
3. **Puluhan `.glb` Diorama Statis tanpa Koordinat Geospasial:** Tidak mendukung batas wilayah `MultiPolygon` PostGIS, query `bbox`, dan elevasi DEM nyata (SRTM/Copernicus).

---

## 4. Evaluasi Teknis & Keputusan Final Frontend: Three.js/R3F vs MapLibre GL JS 3D

| Kriteria Evaluasi | Three.js / React Three Fiber (R3F) | **MapLibre GL JS (3D Terrain + Custom Style)** |
|---|---|---|
| **Kesesuaian Data Geospasial (PostGIS + DEM)** | Harus membangun sendiri sistem proyeksi `EPSG:4326 → XYZ`, pemotong tile DEM, LOD quadtree, dan *frustum culling*. | **Native** membaca *Terrain-RGB / Terrarium* tiles dari pipeline Go dan *Vector Tiles* (`MVT`/`PMTiles`) dari batas `puak.boundary` PostGIS. |
| **Clustering & Query Viewport (`bbox`)** | Perlu implementasi proyeksi 3D-to-screen & engine *collision* label manual. | **Native** mendukung clustering berbasis zoom, *symbol placement*, dan *label collision avoidance*. |
| **Mode Fallback Tanpa 3D (`F-11`)** | Harus membangun komponen peta 2D terpisah dari nol. | **Satu basis kode**: mode 2D cukup mematikan `terrain` dan mengunci `pitch: 0` (ditambah daftar aksesibel). |
| **Performa Android Menengah (~30 fps)** | Rawan *memory spike* jika mesh Sumatera Utara tidak dipecah dengan LOD tile ketat. | Engine tile WebGL yang matang untuk streaming bertahap, menjaga pemakaian RAM tetap stabil di iOS & Android 4GB. |
| **Estetika Diorama / Nuansa Ulos** | Kebebasan shader/clay penuh (seperti `danielyesung.com`). | Dapat dikustomisasi tinggi melalui *stylized cartography* (palet hangat kertas/ulos, hillshade, kabut/sky, ekstrusi 3D) **serta mendukung Custom Layer Three.js** untuk landmark ikonik pilihan (mis. *Rumah Bolon*, *Pusuk Buhit*). |

### Keputusan Final Arsitektur Frontend (Mengunci Pertanyaan Terbuka #1)
**Gunakan `Next.js (App Router SSR)` + `MapLibre GL JS (3D Terrain & Stylized Style)` sebagai engine peta utama**, dipadukan dengan:
1. **Projected HTML `<button>` Markers** (pola adaptasi `danielyesung.com`) untuk hotspot interaktif yang aksesibel penuh.
2. **Boot Poster AVIF/WebP + Lazy-Load MapLibre** agar halaman beranda dan halaman konten SSR tetap memenuhi target **LCP `<= 2,5 detik`**.
3. **Custom Three.js Layer (Opsional di Fase 2/3)** di atas MapLibre hanya untuk model 3D landmark arsitektur khas (*Rumah Bolon*, *Siwaluh Jabu*, *Bagas Godang*), menjaga anggaran aset tetap ringan.

---

## 5. Estimasi Risiko Performa & Anggaran Aset 3D Tanah Batak

Agar target **LCP `<= 2,5 detik` (4G)**, **INP `<= 200ms`**, **CLS `<= 0,1`**, dan **~30 fps di ponsel Android RAM 4 GB** tercapai:

| Kategori Aset | Anggaran Awal Maksimal (Initial Load) | Strategi Optimasi |
|---|---|---|
| **JS Core (App Shell + SSR Hydration)** | `< 200 KB` gzipped | MapLibre & modul 3D dimuat via `next/dynamic(..., { ssr: false })`. |
| **Bundle Engine Peta (MapLibre + Style)** | `< 300 KB` gzipped | Tanpa library physics WASM; manfaatkan *On-Demand / Repaint-on-interaction*. |
| **Boot Poster / Pre-render Overview** | `< 80 KB` (`AVIF`/`WebP`) | Ditampilkan dengan `fetchpriority="high"` sebagai LCP sebelum WebGL siap. |
| **Terrain Tiles (DEM Level 0 Overview, `z6–z9`)** | `< 500 KB` total untuk viewport awal | Konversi DEM Copernicus GLO-30 oleh pipeline Geodata CLI menjadi **Terrarium Lossless WebP (`512×512`)** dalam arsip `.pmtiles` (`z6–z12`) dengan kuantisasi presisi sub-meter agar tidak membengkak. |
| **Vector Tiles Batas 6 Puak & Landmark** | `< 250 KB` (MVT/PMTiles terkompresi Brotli) | Simplifikasi geometri per level zoom (`ST_SimplifyPreserveTopology`). |
| **Model 3D Landmark Opsional (Fase 2/3)** | `< 150 KB` per `.glb` (maks. `< 1 MB` aktif di viewport) | Kompresi mesh **Draco/Meshopt** + tekstur **KTX2**; hanya dimuat saat kamera masuk Level 1/2 (`lazy`). |
| **Audio Ambience (Fase 3 / P2)** | `0 KB` saat initial load | Tidak di-preload; kontrol `Mute/Unmute` pada HUD baru ditampilkan pada Fase 3 (`F-25`). |
