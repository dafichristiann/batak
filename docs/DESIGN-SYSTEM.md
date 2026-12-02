# Design System & UX Specification — Tanah Batak (`DESIGN-SYSTEM.md`)

**Versi:** 0.2 (Audit-Hardened · WCAG 2.2 AA Verified) · **Tanggal:** 2 Desember 2026  
**Status:** Siap untuk Fase 0 (Prototipe UI & Style MapLibre)  
**Referensi Utama:** [PRD v0.3](./PRD-Tanah-Batak-v0.2.md) · [Laporan REA](./rea-danielyesung-report.md)

---

## 1. Arah Visual & Prinsip Desain

Tanah Batak memadukan **editorial hangat bergaya arsip/museum budaya** dengan **kekuatan simbolis tenun Ulos** (*merah, hitam/arang, putih gading, emas*) dan **lanskap geografi Sumatera Utara** (kaldera Toba, Bukit Barisan, dan danau vulkanik).

### Prinsip Inti
1. **Peta sebagai Panggung Utama, UI sebagai Kartu Arsip:** Mengadaptasi pola kartu mengambang dari referensi (`danielyesung.com`), elemen UI memakai permukaan kertas gading hangat beropasitas tinggi agar kontras teks tidak pernah turun akibat warna peta di belakangnya.
2. **Arsitektur Token 2-Tier (Primitif → Semantik) + Wajib Lolos WCAG 2.2 AA:** Token primitif menyimpan nilai warna; komponen UI **hanya** boleh mengonsumsi token semantik berdasarkan peran (*role*), tidak pernah menyebut hue atau hex mentah. Seluruh pasangan terukur memenuhi rasio minimal `4.5:1` (teks normal) dan `3.0:1` (UI/teks besar).
3. **Bentuk Sebelum Warna (WCAG 1.4.1):** 9 kategori hotspot wajib dibedakan melalui **ikon siluet geometris unik** + warna; seluruh status validasi/kesalahan wajib memakai **ikon + teks + warna**.
4. **Satu Bahasa Token untuk 3D, 2D, & SSR:** CSS Custom Properties menjadi sumber kebenaran tunggal untuk UI HTML, style MapLibre GL JS, dan tema terang/gelap (`F-19`).

---

## 2. Sistem Warna & Token Semantik (Terukur WCAG 2.2 AA)

### Tier 1 — Token Primitif (Tidak Dipakai Langsung di Komponen)
```css
:root {
  --raw-ivory-50: #FBF7F0;
  --raw-ivory-100: #F2E9DB;
  --raw-sand-200: #EAE0D0;
  --raw-charcoal-950: #141210;
  --raw-charcoal-900: #1E1A17;
  --raw-charcoal-850: #1F1A17;
  --raw-charcoal-800: #29231F;
  --raw-stone-700: #574D44;
  --raw-stone-300: #BFB4A6;
  --raw-ulos-red-700: #9E2A22;
  --raw-ulos-red-400: #EB7368;
  --raw-ulos-gold-800: #7A540B;
  --raw-ulos-gold-500: #C89B3C;
  --raw-ulos-gold-400: #E5B84B;
  --raw-toba-700: #235E6E;
  --raw-toba-300: #6BB6C8;
}
```

### Tier 2 — Token Semantik Peran (Light Mode & Dark Mode)
| Token Semantik | Light Mode | Dark Mode | Rasio Kontras Terukur (on Card / Subtle) | Peran |
|---|---|---|---|---|
| `--color-bg-canvas` | `#EAE0D0` | `#141210` | — | Latar dasar halaman & fog peta |
| `--color-surface-card` | `#FBF7F0` | `#1E1A17` | — | Panel konten, halaman SSR, modal |
| `--color-surface-floating` | `rgba(251, 247, 240, 0.96)` | `rgba(30, 26, 23, 0.96)` | — | Pill HUD & dropdown (opasitas 96% mencegah bleed warna terrain) |
| `--color-surface-subtle` | `#F2E9DB` | `#29231F` | — | Tab non-aktif, kotak sitasi, metadata |
| `--color-text-primary` | `#1F1A17` | `#F5EFE6` | Light `16.14:1` · Dark `15.12:1` (**AAA**) | Judul, paragraf editorial, label utama |
| `--color-text-secondary` | `#574D44` | `#BFB4A6` | Light `7.71:1` / `6.84:1` · Dark `8.47:1` / `7.60:1` (**AA/AAA**) | Subjudul, metadata, keterangan sumber |
| `--color-text-disabled` | `#7A6F64` | `#8E8477` | — | Label kontrol tidak aktif (hanya untuk elemen `disabled`) |
| `--color-border-subtle` | `rgba(31, 26, 23, 0.16)` | `rgba(245, 239, 230, 0.18)` | — | Garis pembatas kartu & tabel |
| `--color-accent-primary` | `#9E2A22` | `#EB7368` | Light `7.00:1` / `6.22:1` · Dark `5.91:1` / `5.30:1` (**AA/AAA**) | Aksi utama, indikator tab aktif, penanda utama |
| `--color-text-on-accent` | `#FFFFFF` | `#141210` | Light `7.48:1` (**AAA**) · Dark `6.39:1` (**AA**) | Teks di atas tombol filled `--color-accent-primary` |
| `--color-accent-secondary` | `#7A540B` | `#E5B84B` | Light `6.34:1` / `5.63:1` · Dark `9.29:1` / `8.33:1` (**AA/AAA**) | Teks/ikon aksen emas |
| `--color-ornament-decor` | `#C89B3C` | `#D4AF37` | — | Ornamen non-teks (garis gorga/motif ulos) |
| `--color-accent-link` | `#235E6E` | `#6BB6C8` | Light `6.79:1` / `6.02:1` · Dark `7.53:1` / `6.76:1` (**AA/AAA**) | Tautan teks, aksen perairan Toba |
| `--color-focus-ring` | `#1D4ED8` | `#93C5FD` | `>= 4.5:1` | Outline `:focus-visible` `2px solid` (`offset: 2px`) |
| `--color-scrim` | `rgba(20, 18, 16, 0.45)` | `rgba(0, 0, 0, 0.65)` | — | Latar belakang modal dialog |

### Token Status Sistem (Wajib Dipasangkan dengan Ikon + Teks)
| Token Status | Light Mode (on `#FBF7F0`) | Dark Mode (on `#1E1A17`) | Peran |
|---|---|---|---|
| `--color-status-danger` | `#B42318` (`6.16:1` AA) | `#F87171` (`6.25:1` AA) | Error form `F-26`, gagal muat API, alert |
| `--color-status-warning` | `#92400E` (`6.64:1` AA) | `#FBBF24` (`10.35:1` AAA) | Banner `sacred_restricted`, status `pending` / `disputed` |
| `--color-status-success` | `#166534` (`6.68:1` AA) | `#4ADE80` (`9.92:1` AAA) | Status `verified` / `published`, sukses simpan |
| `--color-status-info` | `#1D4ED8` (`6.28:1` AA) | `#60A5FA` (`6.80:1` AA) | Info Fase 2 wilayah non-Toba, fallback bahasa |

### Palet 6 Puak (Terpisah Light vs Dark — Seluruh Pasangan Lolos `>= 5.3:1`)
Di DB tabel `puak` menyimpan `color_light_hex` dan `color_dark_hex` (bukan 1 hex tunggal):
- **Toba:** Light `#9E2A22` (`7.00:1`) · Dark `#EB7368` (`5.91:1`)
- **Karo:** Light `#A34E12` (`5.38:1` on card; `#FFFFFF` on fill `5.74:1`) · Dark `#F0944D` (`7.45:1`; `#141210` on fill `8.05:1`)
- **Simalungun:** Light `#7A540B` (`6.34:1`) · Dark `#E5B84B` (`9.29:1`)
- **Pakpak:** Light `#256151` (`6.76:1`) · Dark `#5AC2A6` (`7.98:1`)
- **Angkola:** Light `#544482` (`7.78:1`) · Dark `#B19EE6` (`7.33:1`; `#141210` on fill `7.92:1`)
- **Mandailing:** Light `#1F5572` (`7.56:1`) · Dark `#6FB4DB` (`7.59:1`)

---

## 3. Tipografi & Dukungan Aksara (Latin + 5 Varian Surat Batak)

### Font Stack
| Peran | Font Keluarga | Sumber & Loading |
|---|---|---|
| **Display & Heading** | `Plus Jakarta Sans` atau `Figtree` (`600`–`800`) | Self-hosted `woff2` (`font-display: swap`) |
| **Body & UI** | `Plus Jakarta Sans` / `Inter` (`400`–`600`) | Keterbacaan tinggi pada tabel adat & mobile |
| **Aksara Daerah (Surat Batak)** | `Noto Sans Batak` (blok Unicode `U+1BC0`–`U+1BFF`) | Self-hosted `woff2` dengan OpenType shaping HarfBuzz |

### Aturan Tag Bahasa BCP-47 (Wajib untuk Screen Reader & OpenType `locl`)
Jangan gunakan kode kolektif `lang="btk"` saja. Setiap teks daerah/aksara wajib memakai subtag spesifik (WCAG 3.1.2):
- Toba: `lang="bbc"` (Latin) / `lang="bbc-Batk"` (Surat Batak)
- Karo: `lang="btx"` / `lang="btx-Batk"`
- Simalungun: `lang="bts"` / `lang="bts-Batk"`
- Pakpak: `lang="btd"` / `lang="btd-Batk"`
- Mandailing: `lang="btm"` / `lang="btm-Batk"`
- Angkola: `lang="akb"` / `lang="akb-Batk"`

### Skala Tipografi
- **H1 Halaman Konten:** `clamp(1.75rem, 3vw, 2.5rem)`, line-height `1.2`, letter-spacing `-0.02em`.
- **H2 Panel Hotspot:** `1.375rem` (`22px`), line-height `1.25`.
- **Body Editorial:** `1rem` (`16px`), line-height `1.65`, lebar baca maks. `65ch`.
- **Surat Batak (`*-Batk`):** Minimal `1.375rem` (`22px`), line-height `1.85` agar diakritik (*anak ni surat*) dan pembunuh vokal (*pangolat* `U+1BF2` / *panongonan* `U+1BF3`) tidak bertabrakan.

---

## 4. Ikonografi, Marker Peta (9 Kategori), & Pemutar Lagu (`F-06`)

### 9 Kategori Hotspot (Kanonik `content_entity_type`)
Setiap marker dirender sebagai **Projected HTML `<button>`** di atas kanvas MapLibre, memakai ikon siluet SVG unik (`aria-hidden="true"`):

| Kategori | Kode Kanonik | Fase | Bentuk Ikon Siluet |
|---|---|---|---|
| **Marga / Merga** | `clan` | P0 (F1) | Perisai / Cabang silsilah |
| **Adat & Kekerabatan** | `custom` | P0 (F1) | Tiga pilar (*Dalihan / Rakut / Tolu / Sulang*) |
| **Lagu & Musik** | `song` | P0 (F1) | Gondang / Not musik |
| **Sejarah & Linimasa** | `history_event` | P0 (F1) | Prasasti / Monumen |
| **Ulos & Tenun** | `ulos` | P1 (F2) | Motif belah ketupat tenun |
| **Kuliner Khas** | `dish` | P1 (F2) | Mangkuk sajian |
| **Wisata & Rute** | `tourism` | P1 (F2) | Kompas / Penanda rute |
| **Tokoh Penting** | `figure` | P1 (F2) | Siluet figur / Sorban |
| **Rumah Adat** | `house` | P1 (F2) | Atap pelana melengkung (*Ruma/Jabu/Bagas/Sapo Jojong*) |

### Ukuran Target Sentuh, Culling, & Tooltip (`SC 2.5.8` & `SC 1.4.13`)
- **Kontrol HUD & Pin Hub Utama:** Minimal **`44 × 44 px`**.
- **Pin Sekunder:** Minimal **`28 × 28 px`** (area klik dengan padding transparan; melampaui batas minimum WCAG 2.2 `24 × 24 px`).
- **Legenda Mini Persisten:** Di mobile saat label disembunyikan (`.nolabel`), tombol `?` atau pill filter menampilkan legenda ikon ringkas agar 9 bentuk tetap mudah dikenali.
- **Tooltip Hover/Fokus (`WCAG 2.2 SC 1.4.13`):** Muncul saat hover/fokus keyboard, tetap terbuka saat kursor pindah ke tooltip (*hoverable*), dapat ditutup dengan tombol `Esc` (*dismissible*), dan pada perangkat sentuh tidak menghalangi tap membuka panel.

### Komponen Pemutar Lagu & Audio (`F-06`, P0 — Wajib WCAG 1.2.1 & 1.4.2)
- **Mode Berizin (`public_domain` / `traditional_ebt` / `licensed`):**
  - Kontrol native/kustom keyboard-accessible (`Play/Pause`, `Seek`, `Mute`, `Volume`), **dilarang autoplay**.
  - Wajib menyertakan panel akordeon **Transkrip Lirik & Terjemahan** (`<details>` / region terstruktur dengan tag `lang` BCP-47 daerah) serta baris atribusi pencipta/pemegang hak terkait.
- **Mode Tautan Resmi (`metadata_link_only`):**
  - Tidak ada pemutar MP3 lokal maupun lirik utuh; tampilkan kartu metadata faktual (judul, pencipta, tahun, konteks budaya) + tombol tautan/embed resmi (`<iframe title="Pemutar resmi: ...">` dengan pemeriksaan ketersediaan takarir bila video).

---

## 5. Tata Letak Responsif, Kontrol Non-Drag Peta, & Aksesibilitas

### Aksesibilitas Kanvas & Manajemen Fokus (`50+` Pins)
1. **Skip Link Awal Halaman:** Link tersembunyi hingga fokus: *"Lewati peta 3D ke Mode Daftar Lokasi & Konten"* (langsung melompat ke daftar terstruktur tanpa melewati puluhan pin).
2. **Semantik `<canvas>`:** Pembungkus kanvas MapLibre diberi `role="region"` + `aria-label="Peta 3D Interaktif Tanah Batak"`; elemen `<canvas>` itu sendiri diberi `aria-hidden="true"` karena seluruh hotspot & kontrol sudah tersedia sebagai elemen HTML overlay dan Mode Daftar.
3. **Roving `tabindex` & Viewport Culling:** Kontainer pin proyeksi HTML memakai pola **roving `tabindex`** (hanya 1 *tab-stop* masuk ke gugus pin; berpindah antar pin menggunakan `ArrowLeft/Right/Up/Down` sesuai urutan spasial kiri-ke-kanan, atas-ke-bawah; maksimal `<= 25` pin tak-tercluster di DOM pada satu waktu; pin di luar frustum atau di balik drawer diberi `inert`).
4. **Shortcut Keyboard Aman (`WCAG 2.2 SC 2.1.4`):** Gunakan kombinasi **`Ctrl+K` / `Cmd+K`** untuk membuka Pencarian Global (hindari shortcut satu huruf polos `/` yang bentrok dengan pengguna pembaca layar/dikte).

### Desktop (`>= 1024px`) & Mobile (`< 768px`)
- **Top Bar Mengambang:** Logo *Tanah Batak* + pemilih cepat 6 Puak + tombol `Mode Ringan / 2D` + Search trigger (`Ctrl+K`) + Pemilih Bahasa (`[Fase 2 — F-18]`) + Tombol `Mute Ambience` (`[Fase 3 — F-25]`, **disembunyikan pada Fase 1–2**).
- **HUD Kontrol Kamera Non-Drag Lengkap (`WCAG 2.2 SC 2.5.7`):**
  - Zoom In (`+`), Zoom Out (`-`).
  - **Pad Geser (Pan N/S/E/W)** atau tombol arah kompak.
  - **Kompas & Putar (`Bearing -45° / Reset Utara / +45°`)** dan **Toggle Sudut Pandang (`2D Datar 0° / 3D Miring 55°` untuk `pitch`)**.
  - `Reset Overview` & `?` (Panduan Eksplorasi).
  - Pada mobile (`< 768px`), HUD kontrol diletakkan rapi di tepi bawah-kanan/kiri agar tidak menabrak header.
- **Panel Konten (Drawer `420px` ↔ Bottom Sheet `peek 25% / half 50% / expanded 88%`):**
  - Tombol non-drag di header sheet: `Perluas / Perkecil` dan `Tutup (×)`.
  - Tautan jelas terpisah: **"Profil Lokasi Lengkap"** (`/places/:slug`) pada header panel lokasi, dan **"Baca Detail Lengkap"** (`/clans/:slug`, dll.) pada tiap kartu item tab.
  - `touch-action` terisolasi pada tab horizontal dan isi bacaan; `padding` kamera otomatis menggeser titik agar tidak tertutup sheet.
- **Konten Sakral (`sensitivity = 'sacred_restricted'`):**
  - Banner penafian wajib (`--color-status-warning`) tampil sebelum isi teks; jika `media.is_sensitive = true`, media tertutup di balik konfirmasi klik (*"Tampilkan media sensitif"*), dan halaman SSR menggunakan **banner/thumbnail netral untuk `og:image`** (dilarang memakai foto sensitif sebagai preview media sosial).
- **`prefers-reduced-motion: reduce`:** Ganti seluruh `flyTo()` menjadi `jumpTo()` instan (`0ms`) atau fade `<= 150ms`, matikan animasi idle.
