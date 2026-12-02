# Kebutuhan Tech Stack, Library, & Keputusan Teknis (`TECH-STACK-AND-LIBRARIES.md`)

**Versi:** 0.2 (Audit-Hardened) · **Tanggal:** 2 Desember 2026  
**Target Stack:** Next.js 15 · MapLibre GL JS · NestJS · Go · PostgreSQL 16/PostGIS · Redis 7 · S3  
**Dokumen Terkait:** [PRD v0.3](./PRD-Tanah-Batak-v0.2.md) · [Laporan REA](./rea-danielyesung-report.md) · [Riset Geodata](./RESEARCH-BATAK-MAP-GEODATA.md)

---

## 1. Architecture Decision Records (ADR) Fase 0

| ID | Keputusan | Pilihan Terpilih | Alternatif yang Ditolak & Alasan |
|---|---|---|---|
| **ADR-01** | Engine Peta 3D | **MapLibre GL JS (3D Terrain + Projected HTML Markers)** (+ opsional Three.js `CustomLayerInterface` di Fase 2/3) | Three.js/R3F murni (harus buat tile DEM/LOD, proyeksi GIS, clustering, dan peta 2D terpisah dari nol). |
| **ADR-02** | Format Terrain & Basemap | **Terrarium Lossless WebP dalam `.pmtiles` (`512×512`, `z6–z12`) + MVT `.pmtiles` + Protomaps OSM `.pmtiles`** via S3/CDN immutable | Serving tile dinamis lewat NestJS (bottleneck *double-hop*); WebP lossy (menimbulkan galat elevasi ±256m). |
| **ADR-03** | Topologi Backend Fase 1–2 | **NestJS Modular Monolith** + **1 Go Worker** (media/outbox) + **Geodata CLI terpisah** (`GDAL/tippecanoe`) | 3 microservice Go runtime di MVP atau menaruh GDAL/Python ke dalam image runtime worker. |
| **ADR-04** | Akses DB di NestJS | **SQL-first Query Builder (`Kysely` + `pg`)** | ORM berat yang menyembunyikan PostGIS `ST_*`, `pg_trgm`, *partial index*, FK komposit, dan *keyset cursor*. |
| **ADR-05** | Alat Migrasi SQL Tunggal | **`golang-migrate`** *(dikunci — dijalankan langsung ke Postgres, **bypass PgBouncer**)* | Atlas/Prisma Migrate terpisah (mengurangi risiko ketidakcocokan advisory lock sesi & trigger PL/pgSQL). |
| **ADR-06** | Cache, Pool, & Revalidasi | **Redis 7 (Wajib)** + **PgBouncer** (Transaction Mode) + Next.js `POST /api/revalidate` | In-memory cache Node.js (tidak sinkron antar replica Next.js/NestJS). |

---

## 2. Daftar Library Frontend (`apps/web`)

| Paket | Kategori | Peran di Tanah Batak | Catatan Performa / Keamanan |
|---|---|---|---|
| `next` (v15 App Router, `react` v19) | Framework SSR/ISR | Rendering SSR halaman konten (`F-10`), `sitemap.xml`, `POST /api/revalidate` (`revalidateTag`) | Jika multi-replica, gunakan shared Redis cache handler (`@neshca/cache-handler`) agar `revalidateTag` sinkron |
| `maplibre-gl` | WebGL Map Engine | Peta 3D terrain Sumatera Utara, kontrol kamera `flyTo`/`jumpTo`, fallback 2D (`pitch: 0`) | `< 300 KB` gzipped; muat *lazy* (`next/dynamic`, `ssr: false`) setelah boot poster LCP |
| `pmtiles` | Tile Protocol | Protokol `pmtiles://` untuk membaca terrain, batas 6 puak, dan basemap Protomaps langsung dari S3/CDN | Wajib CORS `Allow-Headers: Range, If-Match` & `Expose-Headers: Accept-Ranges, Content-Range, Content-Length, ETag` |
| `supercluster` *(atau server PostGIS)* | Clustering | Pengelompokan pin pada zoom jauh & capping DOM pin aktif (`<= 25` pin tak-tercluster) | Menjaga *roving tabindex* dan FPS tetap ringan |
| `zustand` | State Management | State filter layer, snap bottom sheet, mode 2D/3D, & sinkronisasi pose kamera `history.state` | Ringan (~1 KB) |
| `zod` | Validasi Schema | Validasi parameter query URL deep-link, form laporan koreksi (`F-26`), dan form CMS | Berbagi schema di monorepo `packages/shared` |
| `lucide-react` | Ikonografi UI | Ikon kontrol HUD (`+`, `-`, Pan/Rotate/Tilt, Reset) & basis siluet 9 kategori | Tree-shakable ESM |
| `@tanstack/react-table`, `@tiptap/react` *(CMS)* | Admin CMS | Tabel antrean review/koreksi & rich-text editor; **menyimpan JSON AST tervalidasi Zod**, dirender dengan React serializer (tanpa `dangerouslySetInnerHTML`) | Terisolasi di rute `/admin` (tidak masuk bundle publik) |
| `web-vitals` + Analitik bebas PII (mis. Umami/Plausible) | RUM & KPI | Mengukur `LCP`, `INP`, `CLS`, serta metrik hotspot/tur Bag. 14 tanpa cookie pelacak/PII | Wajib untuk audit metrik Bag. 14 |
| `three` *(Fase 2/3 opsional)* | Custom 3D Layer | Model `.glb` landmark arsitektur via `CustomLayerInterface` | Tidak dimuat pada Fase 1 |

### Pengujian & Kualitas Frontend
- `@playwright/test` — Uji E2E alur `<= 4 klik`, pemulihan pose kamera *Back*, dan Mode 2D.
- `@axe-core/playwright` + Lighthouse CI — Otomatisasi audit **WCAG 2.2 AA** dan Core Web Vitals.
- `vitest` + `@testing-library/react` — Unit/component test panel, pemutar lagu, dan keyboard navigation.

---

## 3. Daftar Library Backend (`apps/api` — NestJS Modular Monolith)

| Paket | Kategori | Peran di Tanah Batak | Catatan Keamanan & Teknis |
|---|---|---|---|
| `@nestjs/core`, `@nestjs/platform-fastify`, `@fastify/helmet`, `@fastify/cookie` | Core API | REST API `/v1/*` & `/admin/*` | Wajib proteksi CSRF (`Origin` check + double-submit token) pada `/auth/refresh` & `/auth/logout` |
| `@nestjs/swagger` | Kontrak OpenAPI | Dokumentasi OpenAPI 3.1 otomatis (RFC 7807 error shape) | Kontrak tunggal untuk TS & Go |
| `pg` + `kysely` | Database Access | Query aman parameterized (PostGIS, CTE graf, `pg_trgm`, outbox) | Terhubung via **PgBouncer**; hindari `SET` sesi tanpa `LOCAL` |
| `ioredis` + `@nestjs/throttler` | Cache & Rate Limit | Cache terkuantisasi tile/grid, distributed rate limit (`/auth/login`, `/v1/corrections`, `/v1/search`), anti-replay TOTP | Wajib aktif di semua lingkungan |
| `argon2` | Password Hashing | Hash password CMS dengan `Argon2id` | `OWASP A02` |
| `@nestjs/jwt`, `otplib`, `qrcode` | Auth & MFA | Access JWT `<= 15m`, Refresh Token Rotation (`auth_refresh_tokens`), TOTP MFA wajib untuk `Admin`/`Reviewer` | Secret TOTP dienkripsi AES-256-GCM sebelum disimpan di `user_mfa` |
| `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post` | Object Storage | Menghasilkan **Presigned POST Policy** ke **Bucket Karantina Private** dengan syarat ketat `content-length-range` & exact `Content-Type` | **Tolak `image/svg+xml` dan `text/html`**; verifikasi kepemilikan `uploaded_by` saat `confirm` |
| `zod` | Validasi & AST | Validasi DTO API dan JSON AST TipTap (hanya `https://`/`http://` pada link, blokir `javascript:`/`data:`) | Cegah Stored XSS (`OWASP A03`) |
| `@opentelemetry/sdk-node` + `pino` | Observabilitas | Log JSON terstruktur + tracing; mask/redact `reporter_email`, token, dan password | Sertakan `request_id` ke `audit_logs` |

---

## 4. Daftar Tool & Library Go (`services/worker` & `services/geodata-cli`)

### A. Runtime Go Worker (`services/worker`)
Dijalankan sebagai background worker (membaca `outbox_events` via `FOR UPDATE SKIP LOCKED`) dan CLI internal:
- **`github.com/jackc/pgx/v5`**: Setel **`QueryExecModeExec`** (atau uji PgBouncer `>= 1.21` dengan `max_prepared_statements`) agar aman di PgBouncer Transaction Mode.
- **`github.com/aws/aws-sdk-go-v2`**: Mengambil upload dari **Bucket Karantina**, memproses, lalu mengunggah hasil bersih dengan `object_key` baru ke **Bucket Publik CDN**.
- **`github.com/h2non/bimg` (`libvips` + `libheif`)**: Validasi *magic bytes* aktual, strip metadata EXIF/GPS, konversi ke WebP/AVIF. Setel environment `VIPS_BLOCK_UNTRUSTED=1` untuk memblokir loader tidak tepercaya (SVG/PDF/ImageMagick). *(Catatan: jangan pakai `disintegration/imaging` karena tidak mendukung WebP/AVIF).*
- **ClamAV (`clamd` TCP client)**: Memindai seluruh file dari Bucket Karantina sebelum status menjadi `clean`. *Catatan RAM:* `clamd` memakan **~1.2–1.8 GB RAM**; jalankan di container berbatas memori eksplisit (`mem_limit: 2g`) dan sediakan profil opsional/mock khusus dev lokal bermemori rendah (wajib aktif di staging/prod).
- **Fase 3 Modules:** Transliterator 5 varian Surat Batak (`U+1BC0–U+1BFF` termasuk `U+1BF2`, `U+1BF3`, `U+1BE6`) & kalkulator kekerabatan rekursif.

### B. Batch Geodata Pipeline (`services/geodata-cli` — Image Terpisah)
Dipisahkan dari runtime worker agar image runtime tetap kecil dan aman:
- **`GDAL`** (`gdalwarp`, `gdal_rasterize` untuk *hydro-flattening* Danau Toba khusus tanpa Danau Sidihoni)
- **`rio-rgbify`** (Python rasterio — encoding Terrarium dengan kuantisasi presisi & **Lossless WebP** `z6–z12`)
- **`tippecanoe`** + **`go-pmtiles`** (mengemas `sumut-terrain.<hash>.pmtiles`, `puak-boundaries.<hash>.pmtiles`, dan `protomaps-sumut.<hash>.pmtiles`).

---

## 5. Infrastruktur, Operasional, & Ketahanan

| Lapisan | Teknologi & Konfigurasi Wajib | Target Operasional |
|---|---|---|
| **Database** | **PostgreSQL 16 + PostGIS 3.4** (`postgis`, `pg_trgm`, `unaccent`, `pgcrypto`) | Role terpisah: `nestjs_app`, `go_worker`, `migrator` |
| **Connection Pool** | **PgBouncer** (Transaction Mode) | Migrasi SQL **bypass PgBouncer** langsung ke Postgres |
| **Storage & CDN** | **Bucket Karantina (Private)** + **Bucket Publik (CDN Immutable)** | CORS `Range`/`If-Match` aktif; `X-Content-Type-Options: nosniff` |
| **Health & Alerts** | `/health/live` & `/health/ready` pada NestJS & Worker | Alert jika `outbox_events` gagal (`dead_lettered_at IS NOT NULL`) atau `clamd` offline |
| **Backup & Recovery** | `pg_dump` harian + WAL archiving terenkripsi di bucket terpisah | **RPO `<= 24 jam`** (atau `<= 15 menit` dengan WAL-G), **RTO `<= 2 jam`**, uji *restore* tiap kuartal |
| **CI/CD** | GitHub Actions | Lint, Vitest, Playwright + axe-core, `npm audit`, `govulncheck`, Trivy container scan, uji migrasi DB |
