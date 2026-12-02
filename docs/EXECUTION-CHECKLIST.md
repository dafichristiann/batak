# Checklist Eksekusi Proyek Tanah Batak (`EXECUTION-CHECKLIST.md`)

**Acuan Utama:** [PRD v0.3](./PRD-Tanah-Batak-v0.2.md) · [Tech Stack](./TECH-STACK-AND-LIBRARIES.md) · [Design System](./DESIGN-SYSTEM.md)  
Setiap tahap dan fitur ditandai `[x]` setelah diimplementasikan dan terverifikasi.

---

## Fase 0 — Discovery, Fondasi Infrastruktur, & Spike Teknis
- [x] **0.1 Inisiasi Monorepo & Infrastruktur Lokal:** Struktur `apps/web`, `apps/api`, `services/worker`, `packages/shared`, `infra/migrations`, dan `docker-compose.yml` (PostgreSQL 16 + PostGIS 3.4 Alpine di port `5433:5432`, PgBouncer `v1.26.1-p0` dengan `AUTH_QUERY`, Redis 7 Alpine, RustFS S3-compatible + bucket `tanahbatak-quarantine` & `tanahbatak-public`, serta `clamav` profil opsional; bind mount persisten di `.docker-data/*` pada Drive D). *(Terverifikasi: `packages/shared` build & 4/4 test lulus).*
- [x] **0.2 Skema Database & Migrasi Awal:** Seluruh DDL Bagian 9 PRD v0.3 (`000001_init_schema.up.sql`, `000002_triggers_and_roles.up.sql`) diterapkan live ke `tanahbatak-postgres` (PostGIS 3.4), dengan verifikasi trigger `prevent_clan_cycle()` dan proteksi `REVOKE DELETE ON audit_logs` untuk `go_worker`.
- [x] **0.3 Pipeline Geodata & Draft Batas 6 Puak:** Skrip `services/geodata-cli/build_tiles.sh` + draft `puak-boundaries.geojson` (`z6–z12` Lossless WebP + overzoom `z13`); integrasi MapLibre 3D/2D di `apps/web`.

## Fase 1 — MVP (Fokus Konten Toba + Kerangka 6 Puak)
- [x] **F-01 / F-11 Peta 3D Interaktif & Fallback 2D/Daftar:** MapLibre 3D/2D (`MapCanvas.tsx`), WebGL2 capability gate, `prefers-reduced-motion` (`jumpTo`), detektor FPS gerak aktif, kontrol non-drag (`+`, `-`, Pan N/S/E/W, Bearing, Tilt, Reset), *roving tabindex* HTML pins, skip link, dan Mode Daftar setara (`BatakMapExplorer.tsx`).
- [x] **F-02 Panel Konten Bertab (MVP):** Desktop Drawer (`420px`) ↔ Mobile Bottom Sheet (`peek/half/expanded`) bertab `clan`, `custom`, `song`, `history_event` + deep-link URL sync.
- [x] **F-03 Profil Enam Puak (`/puak`, `/puak/:slug`):** 6 puak terverifikasi (*Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing*), istilah lokal (*Merga/Beru*, *Rakut Sitelu*, *Tolu Sahundulan*, *Sulang Silima*, *Dalian Na Tolu*, *Sapo Jojong*), specimen Surat Batak BCP-47 (`*-Batk`), & status Fase 2 non-Toba.
- [x] **F-04 Direktori Marga (`/clans`, `/clans/:slug`):** 30 marga awal di `mvp-seed.json`, pencarian fuzzy + `aliases`, filter per puak (`clan_puak` M:N) & huruf awal, serta relasi & `"Lihat di Peta 3D"`.
- [x] **F-05 Adat & Kekerabatan (`/customs`, `/customs/:slug`):** 10 entri adat terpisah per puak, diagram perbandingan 6 puak, serta penanda `sacred_restricted` (*Mangokal Holi*).
- [x] **F-06 Lagu & Musik (`/songs`, `/songs/:slug`, `/v1/songs/:slug/lyrics`):** 10 lagu terverifikasi, `403` gating di API (`Lyrics 403 Gating: OK (403)`), dan `SongPlayerCard` dengan transkrip WCAG 1.2.1.
- [x] **F-07 Sejarah & Linimasa (`/history`, `/history/:slug`):** 10 peristiwa sejarah (exact date + era range) mencakup Barus, Bakara/Sisingamangaraja, Ambarita, Tomok, Silindung, dan Ugamo Malim.
- [x] **F-08 Pencarian Global (`/v1/search` & Modal `Ctrl+K`):** Pencarian lintas `place`, `puak`, `clan` (+ aliases), `custom`, `song`, `history_event` dengan keyset cursor + tombol *Terbang ke Lokasi*.
- [x] **F-09 CMS Admin & Revisi Live (`/admin` & `/admin/*`):** Auth JWT + TOTP MFA + refresh token reuse detection + RBAC (`Editor`, `Reviewer`, `Admin`), *no self-approve*, `content_revisions` terpisah, Presigned POST karantina, Go Worker (`ValidateMagicBytes`, `ScanClamAV`, `Outbox`, `Search Normalize`), & `audit_logs`.
- [x] **F-10 Halaman Konten SSR & SEO:** Next.js 15 App Router SSR seluruh entitas, `/sitemap.xml`, `/api/revalidate`, dan Open Graph.
- [x] **F-26 Laporan Koreksi Pengunjung (`CorrectionModal` & `POST /v1/corrections`):** Validasi Zod, rate limit, dan antrean `/admin/corrections`.
- [x] **Verifikasi Build & Unit/Integration Suite:**
  - `@tanah-batak/shared`: `tsc` + 4/4 test lulus.
  - `@tanah-batak/api`: `tsc` + 6/6 Vitest integration tests lulus + live Fastify smoke test (`Health: ok`, `Puak: 6`, `Places: 12`, `Search hits: 14`, `Lyrics 403`).
  - `@tanah-batak/web`: `next build` (12 rute sukses, `/` First Load JS `132 kB`) + 3/3 Vitest tests lulus.
  - `services/worker` (Go): `go build ./cmd/worker` + seluruh unit test (`internal/media`, `internal/outbox`, `internal/search`) lulus (`-count=1`).
- [x] **Verifikasi Runtime Live dengan Docker Desktop:** Stack Docker Compose aktif (`postgres`, `pgbouncer`, `redis`, `rustfs`) dengan data di `.docker-data/` (Drive D), migrasi SQL (`000001` & `000002`) lulus tanpa error, `seed-postgres.mjs` mengisi 78 entitas + 9 sumber + 2 bucket S3, Go Worker menyinkronkan 78/78 `outbox_events` → `search_documents` via PgBouncer `:6432`, NestJS API (`USE_PG=true`) terhubung ke PostGIS 3.4 & menulis `correction_reports`, serta inspeksi browser live pada `http://localhost:3000` (desktop `1280x800` & mobile `390x844`, mode 3D/2D/List, dark/light, tab drawer, `/clans/simanjuntak`, `/songs/o-tano-batak`, `/puak/karo`) lulus tanpa error konsol. *(Catatan: audit otomatis `axe-core` CI terpisah tetap dijadwalkan sebelum rilis produksi).*

---

## Fase 2 — Konten Penuh 6 Puak & Ekspansi Fitur
- [x] **2.1 Migrasi & Ekspansi Skema (`000003_fase2_expansion.up.sql`):** Menambah enum `'glossary'` dan 6 tabel subtipe berindeks FK (`ulos`, `dishes`, `tourism_routes`, `figures`, `houses`, `glossary_terms`) beserta hak akses `nestjs_app` & `go_worker`.
- [x] **2.2 Aktivasi Penuh 6 Puak & Dataset Dwibahasa (`id`/`en`):** Mengaktifkan keenam puak (`mvpReady: true`) serta menambah 11 lokasi lintas Karo, Simalungun, Pakpak, Angkola, dan Mandailing (total 23 lokasi, 138 `content_items`, 276 dokumen `search_documents` dwibahasa via Go Worker).
- [x] **F-12 Ulos & Tenun Adat (`/v1/ulos`, `/ulos`, `/ulos/:slug`):** 8 kain adat (*Ulos*, *Uis*, *Hiou*, *Oles*) terhubung ke puak & lokasi.
- [x] **F-13 Kuliner Khas (`/v1/dishes`, `/dishes`, `/dishes/:slug`):** 9 hidangan lintas puak dengan penandaan transparan status `Halal` / `Non-Halal`.
- [x] **F-14 Wisata & Rute Tematik (`/v1/tourism`, `/tourism`, `/tourism/:slug`):** 6 rute perjalanan tematik lengkap dengan durasi, musim terbaik, tips etika, dan daftar titik singgah.
- [x] **F-15 Tokoh Sejarah & Budaya (`/v1/figures`, `/figures`, `/figures/:slug`):** 7 tokoh lintas puak terhubung ke lokasi bersejarah.
- [x] **F-27 Rumah Adat & Arsitektur (`/v1/houses`, `/houses`, `/houses/:slug`):** 5 tipe rumah adat (*Ruma Bolon*, *Siwaluh Jabu*, *Rumah Bolon Purba*, *Sapo Jojong*, *Bagas Godang*) + elemen struktur.
- [x] **F-17 Glosarium Adat (`/v1/glossary`, `/glossary`):** 14 istilah adat dwibahasa dapat dicari & difilter per puak.
- [x] **F-18 Switcher Bahasa (`ID` / `EN`) & 9 Layer/Tab Peta:** Toggle `ID`/`EN` live pada peta explorer (`BatakMapExplorer.tsx`), `?lang=en` pada rute SSR & pencarian Pg (`search_documents`), serta 9 kategori filter & tab panel lokasi (`ALL_HOTSPOT_TYPES`).
- [x] **Verifikasi Fase 2 (Live Docker + API + Browser):**
  - `@tanah-batak/shared`: `tsc` + 4/4 test lulus.
  - `@tanah-batak/api`: `tsc` + 7/7 test lulus + verifikasi live `USE_PG=true` (`dbContentItems: 138`, `searchDocumentsCount: 276`, `search?q=Siwaluh&lang=en` → `Siwaluh Jabu Communal House (Karo)`).
  - `@tanah-batak/web`: `next build` (18/18 rute, `/` `133 kB` First Load JS) + 4/4 test lulus + inspeksi browser live desktop (`1280x800`) & mobile (`390x844`) pada `/`, `/ulos`, `/dishes`, `/tourism/rute-3-hari-danau-toba`, `/figures/liberty-manik`, `/houses/bagas-godang-mandailing`, `/glossary`, dan `/puak/karo` (HTTP 200, 0 error konsol).

---

## Fase 3 — Fitur Lanjutan, Layanan Go, & Penyelesaian Menyeluruh
- [x] **3.1 Migrasi & Seed Fase 3 (`000004_fase3_features.up.sql`):** Menambah tabel `guided_tours`, `guided_tour_stops`, `quiz_questions`, dan `quiz_options`, serta memperluas marga induk menjadi **41 marga** mencakup *Merga Silima* Karo, *Damanik* Simalungun, *Manik/Berutu* Pakpak, dan *Lubis/Nasution/Harahap* Mandailing–Angkola.
- [x] **F-22 Konverter 5 Varian Surat Batak di Go (`/internal/script/convert`, `/v1/script/convert`, `/script`):** Mendukung urutan logis Unicode untuk `toba`, `karo`, `simalungun`, `pakpak`, dan `mandailing`, membedakan `U+1BF2` (*Pangolat*), `U+1BF3` (*Panongonan*), serta `U+1BE6` (*Tompi* Mandailing) + tag BCP-47 `*-Batk`.
- [x] **F-23 Cek Hubungan Kekerabatan di Go (`/internal/kinship/relation`, `/v1/kinship/check`, `/kinship`):** Penelusuran graf BFS rekursif atas `clans` & `clan_relations` untuk jarak langkah, rumpun bersama, serta catatan wajib validasi tetua adat setempat.
- [x] **F-16 Pohon Silsilah & Rumpun Marga Visual (`/v1/clans/:slug/tree`, `/clans/:slug`):** Komponen `ClanTreeDiagram.tsx` dengan hierarki SVG + tautan induk, serumpun, cabang, serta penegasan cakupan hanya leluhur historis.
- [x] **F-20 Kuis Budaya Bersumber (`/v1/quiz`, `POST /v1/quiz/answers`, `/quiz`):** 6 soal lintas 6 puak tanpa mengirim kunci jawaban pada `GET`, disertai rate-limit dan penjelasan bersumber rujukan akademik setelah pengiriman.
- [x] **F-21 Tur Terpandu di Peta (`/v1/guided-tours`, `BatakMapExplorer.tsx`):** 3 tur multi-titik (Toba, Dataran Tinggi Utara, Jalur Selatan) yang menerbangkan kamera peta 3D/2D sekaligus berjalan utuh di Mode Daftar.
- [x] **F-24 Galeri Media Berlisensi (`/v1/gallery`, `/gallery`):** 5 entri foto/audio dengan badge lisensi eksplisit (*Public Domain*, *CC BY-SA*, *CC BY*, *Izin Tertulis*, *EBT*) dan pemutar studi ritme taganing.
- [x] **F-25 Audio Ambience Peta Opsional:** Tombol toggle mute/play di HUD peta (`BatakMapExplorer.tsx`, mati secara default) dengan sintesis Web Audio API bebas hak cipta.
- [x] **Verifikasi Final Menyeluruh (Go + NestJS + Next.js + Docker + Browser Live):**
  - `services/worker` (Go): `go test -count=1 ./...` (`internal/kinship`, `internal/media`, `internal/outbox`, `internal/script`, `internal/search`) lulus seluruhnya; endpoint HTTP `:8081` terverifikasi live (`engine: "go"`).
  - `@tanah-batak/shared`: `tsc` + 4/4 test lulus.
  - `@tanah-batak/api`: `tsc` + 8/8 test lulus + live `USE_PG=true` (`dbContentItems: 158`, `searchDocumentsCount: 298`).
  - `@tanah-batak/web`: `next build` (**22/22 rute** sukses) + 5/5 test lulus + verifikasi browser live pada `/`, `/clans/siahaan`, `/script`, `/kinship`, `/quiz`, `/gallery`, `/puak/karo` (HTTP 200, 0 error konsol).

---

## Rombak Peta 3D — Diorama Geologis & Miniatur Arsitektur Toba (Three.js)
- [x] **Model Geologi Kaldera Toba (`apps/web/src/lib/toba-geology.ts`):** Mengganti peta dunia tak terbatas dengan diorama geologis khusus Toba (`TOBA_BOUNDS` `lng 98.36..99.22`, `lat 1.94..2.86` dipetakan ke bidang `48 x 56`) mencakup bibir kaldera, cekungan Danau Toba (`905 m`), kubah miring Pulau Samosir + Danau Sidihoni, Terusan Tano Ponggol, puncak Pusuk Buhit (`1.972 m`), Ngarai Bakara, pesisir Balige–Laguboti–Muara, Lembah Silindung (Tarutung), serta lereng pantai barat Barus dengan kliping air danau elips (`lakeShape`) dan alas museum basalt + motif ulos.
- [x] **Miniatur Arsitektur 3D Unik per Lokasi (`apps/web/src/lib/toba-landmarks.ts`):** `createTobaLandmarkMesh` membangun objek Three.js prosedural spesifik untuk 12 lokasi fokus Toba (*Pulau Samosir* Ruma Bolon + Sopo + Hariara, *Pusuk Buhit* altar & cincin kabut, *Ambarita* Batu Parsidangan, *Tomok* sarkofagus Sidabutar & paviliun Sigale-gale, *Pangururan* jembatan lengkung merah-emas Tano Ponggol, *Lembah Bakara* istana & air terjun, *Balige* Balai Tenun Ulos & dermaga, *Laguboti* Bale Pasogit, *Muara* Pendopo Gondang & solu, *Tarutung* menara Bukit Salib Kasih, *Danau Toba* perahu Solu Bolon mengapung, *Barus* paviliun & hariara).
- [x] **Kanvas Interaktif Diorama (`apps/web/src/components/MapCanvas.tsx`, `BatakMapExplorer.tsx`, `globals.css`):** Menghapus penuh ketergantungan MapLibre/tile OSM, menghadirkan kontrol kamera `OrbitControls` + `flyTo` halus, raycast klik langsung ke miniatur 3D, pin HTML *roving-tabindex* dengan anti-tumpuk radial (`compact`), fallback mode 2D *top-down* / daftar, tombol kontrol HUD non-drag, sinkronisasi tur, tema Terang/Gelap, serta pemberitahuan fokus Toba pada puak di luar Toba.
- [x] **Verifikasi Visual & Teknis Diorama Toba:**
  - Inspeksi browser live (`1280x800` overview, zoom klik `Pulau Samosir` + panel drawer, serta mobile `390x844`): **HTTP 200**, **0 error konsol**, **0 request tile OSM**, air kaldera terklip rapi di dalam bibir kaldera, seluruh pin utama (`Pusuk Buhit`, `Pulau Samosir`) bersih di bawah HUD atas.
  - `@tanah-batak/web`: `next build` (**22/22 rute**, `/` `135 kB` First Load JS) & Vitest (`6/6` test) lulus.
