# Dokumentasi Proyek — Tanah Batak (Peta 3D Interaktif Budaya & Geografi)

Direktori ini berisi seluruh dokumen spesifikasi produk, hasil analisis referensi (REA), desain sistem, arsitektur & library teknis, riset geospasial Sumatera Utara, panduan editorial & etika budaya, serta checklist eksekusi proyek.

---

## Daftar Dokumen (Status: Audit-Hardened)

| Dokumen | Fokus & Isi Utama | Sasaran Pembaca |
|---|---|---|
| **[PRD-Tanah-Batak-v0.2.md](./PRD-Tanah-Batak-v0.2.md)** | Spesifikasi produk v0.3 (audit-hardened): fitur `F-01`–`F-27`, kriteria penerimaan, arsitektur NestJS + Go Worker + MapLibre, skema SQL PostgreSQL/PostGIS (`content_items` supertype termasuk `puak` & `place`, `content_revisions` state machine, `search_documents`), dan kontrak API lengkap. | Semua tim (PM, Eng, Design, Konten) |
| **[EXECUTION-CHECKLIST.md](./EXECUTION-CHECKLIST.md)** | Daftar periksa bertahap Fase 0 → Fase 1 MVP untuk melacak setiap fitur yang selesai & terverifikasi. | Semua tim |
| **[rea-danielyesung-report.md](./rea-danielyesung-report.md)** | Hasil inspeksi teknis & visual terhadap `danielyesung.com` (Lampiran A): pola yang diadaptasi vs dihindari, keputusan final **Next.js + MapLibre GL JS 3D**, dan anggaran aset 3D. | Frontend, Tech Lead, UX |
| **[DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)** | Token 2-tier bernuansa Ulos terukur **WCAG 2.2 AA** Light & Dark Mode, token status, tipografi Latin + **Noto Sans Batak** (`U+1BC0–U+1BFF`, subtag BCP-47), pemutar lagu `F-06`, roving HTML pins, dan kontrol non-drag peta lengkap. | UI/UX Designer, Frontend |
| **[TECH-STACK-AND-LIBRARIES.md](./TECH-STACK-AND-LIBRARIES.md)** | ADR-01 s.d. ADR-06, library terverifikasi untuk Frontend (`next` 15, `maplibre-gl`, `pmtiles`), Backend (`NestJS`, `kysely`, `ioredis`, `argon2`, `otplib`, `@aws-sdk/s3-presigned-post`), Go Worker (`pgx/v5`, `bimg`/`libvips`, `ClamAV`), Geodata CLI terpisah, serta backup/RPO/RTO. | Backend, Frontend, DevOps |
| **[RESEARCH-BATAK-MAP-GEODATA.md](./RESEARCH-BATAK-MAP-GEODATA.md)** | Lisensi **Copernicus DEM GLO-30** & evaluasi **FABDEM**, aturan *hydro-flattening* eksklusif Danau Toba (menjaga Danau Sidihoni `1.300 m`), Terrarium **Lossless WebP** `z6–z12`, katalog koordinat WGS84 terverifikasi, dan CORS `Range` `.pmtiles`. | GIS/Go Engineer, Tim Konten |
| **[CMS-EDITORIAL-AND-CULTURAL-GUIDE.md](./CMS-EDITORIAL-AND-CULTURAL-GUIDE.md)** | SOP editorial & revisi live (`no self-approve`), terminologi 6 Puak (*Sapo Jojong*, *Merga/Beru*, dll.), teknis 5 varian Surat Batak (`U+1BF2`, `U+1BF3`, `U+1BE6`, logical order), kepatuhan **UU Hak Cipta No. 28/2014** & **UU PDP No. 27/2022**, serta etika konten sakral. | Tim Konten, Reviewer Adat, Admin, Backend |
