# Riset Peta, Geodata, & Topografi Daerah Batak (`RESEARCH-BATAK-MAP-GEODATA.md`)

**Versi:** 0.2 (Audit-Hardened · Koordinat & Pipeline Terverifikasi) · **Tanggal:** 2 Desember 2026  
**Tujuan:** Referensi teknis geospasial untuk Fase 0–2 (DEM, lisensi, batas wilayah 6 puak, dan katalog koordinat awal hotspot).  
**Dokumen Terkait:** [PRD v0.3](./PRD-Tanah-Batak-v0.2.md) · [Tech Stack & Libraries](./TECH-STACK-AND-LIBRARIES.md)

---

## 1. Evaluasi & Keputusan Sumber Elevasi (DEM)

Untuk merepresentasikan relief kaldera Danau Toba, Pusuk Buhit, Dataran Tinggi Karo (Sinabung/Sibayak), hingga pegunungan Bukit Barisan (Tapanuli & Mandailing):

| Aspek | **Copernicus DEM GLO-30 (Primer)** | **FABDEM v1.2 (Alternatif Pengurang Bias Kanopi)** | **SRTM 1-Arc Second (30m)** |
|---|---|---|---|
| **Lembaga Sumber** | ESA / Airbus / DLR | University of Bristol (turunan Copernicus GLO-30) | NASA / USGS |
| **Jenis & Resolusi** | ~30m **DSM** (mencakup tinggi tajuk hutan) | ~30m **Bare-Earth DTM** (bias hutan & bangunan dibersihkan) | ~30m (mendekati DTM, terdapat gap-fill) |
| **Lisensi** | **Copernicus Open License** (bebas komersial/edukasi, wajib atribusi, tanpa Share-Alike) | **CC BY 4.0** (bebas komersial/edukasi dengan atribusi, tanpa Share-Alike) | **U.S. Gov Public Domain** |
| **Catatan Bukit Barisan** | Di hutan tropis lebat (Dairi, Batang Gadis, lereng Sinabung), tajuk menambah elevasi 20–35m. Aman untuk terrain global; untuk penempatan `.glb` Fase 2/3 perlu *queryTerrainElevation* atau FABDEM. | Sangat baik untuk menghilangkan artefak kanopi hutan di lereng Bukit Barisan jika evaluasi Fase 0 menunjukkan terrain GLO-30 terlalu berisik. | Cadangan bila tile area tertentu bermasalah. |

### Teks Atribusi Wajib (Copernicus GLO-30)
Wajib ditampilkan di `AttributionControl` MapLibre (`compact: false` pada layar lebar) dan halaman *Tentang / Sumber Data*:

> *"Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved."*

### Parameter Teknis Pipeline Terrain (`.pmtiles` — Wajib Lossless)
- **Bounding Box Cakupan:** `[97.00° E, 0.30° N, 100.50° E, 4.30° N]` (mencakup dari Natal/Mandailing Natal di selatan hingga Tanah Karo/Deli Serdang/Langkat di utara, dan Barus di pesisir barat hingga pesisir timur Simalungun/Asahan).
- **Rentang Zoom Tile DEM:** **`z6 – z12`** (`512 × 512` px). *Menghentikan di `z12` mencegah oversampling melampaui resolusi asli 30m DEM dan menjaga ukuran `.pmtiles` tetap hemat (menghindari pembengkakan hingga ~1 GB pada `z13`).*
- **Format Encoding (Kritis):** **Terrarium Lossless WebP** (`-lossless`, atau PNG terkompresi di dalam `.pmtiles`). **Dilarang memakai WebP lossy**, karena perubahan `±1` pada channel `R` akibat kompresi DCT/chroma subsampling YUV memicu paku elevasi **±256 meter**. Untuk menjaga ukuran overview `z6–z9` `< 500 KB`, lakukan kuantisasi presisi sub-meter (pembulatan channel `B`) sebelum encoding lossless.
- **Aturan *Hydro-Flattening* Khusus Danau Toba (Kritis):**
  - **Jangan** meratakan seluruh poligon `natural=water` ke `905 m mdpl`! Di atas Pulau Samosir terdapat **Danau Sidihoni (`1.300 m mdpl`)** dan **Danau Aek Natonang**, serta **Danau Lau Kawar** di Karo (`~1.450 m mdpl`) yang akan tenggelam/terpotong ~400 m bila ikut diratakan ke 905 m.
  - Terapkan *hydro-flattening* **secara eksklusif** pada poligon badan air utama **Danau Toba** (~`905 m mdpl`), dengan **inner rings (lubang) yang mengecualikan Pulau Samosir** (mengikuti batas terbaru Terusan Tano Ponggol di Pangururan), **Pulau Sibandang**, dan pulau-pulau kecil lainnya, disertai *shoreline blending* di tepian kaldera.

---

## 2. Sumber Batas Wilayah & Pemodelan Wilayah Adat 6 Puak

### Prinsip Pemodelan (`puak.boundary` & `place_puak`)
1. Batas enam puak (**Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing**) adalah **wilayah kultural-linguistik-historis**, bukan 1:1 batas kabupaten modern.
2. **Draft Batas Berbasis Kecamatan:** Susun poligon awal `puak.boundary` dengan menggabungkan **poligon batas kecamatan resmi (BIG RBI / Wilkerstat BPS / Kemendagri)** (bukan level kabupaten utuh agar Kab. Dairi, Humbahas, Karo, dan Tapanuli Tengah dapat terpetakan sesuai *suak*/wilayah adat), lalu haluskan dengan `ST_SimplifyPreserveTopology` dan validasikan bersama narasumber adat 6 puak di Fase 0.
3. **Zona Irisan & Multietnis (`place_puak` M:N):** Lokasi di perbatasan adat atau kota majemuk (seperti *Silalahi/Paropo*, *Tongging/Merek*, *Pematangsiantar*, dan *Padang Bolak*) ditautkan ke lebih dari satu puak via tabel `place_puak (place_id, puak_id, is_primary)`.
4. **Rendering Tumpang Tindih di MapLibre:** Batas puak di Level 0 dirender sebagai garis tepi (*line layer*) + isian beropasitas sangat rendah (`<= 0.12`) agar area perbatasan tidak menghasilkan pencampuran warna palsu.

### Sumber Basemap & Lisensi
- **Batas & Garis Pantai:** BIG Ina-Geoportal / Kemendagri SDPDN / BPS (atribusi: *Badan Informasi Geospasial / Kemendagri*). **Hindari mencampur geometri poligon adat milik proyek ke database turunan OSM ODbL** agar kepemilikan data adat tetap bersih.
- **Basemap Jalan, Sungai, & Label Geografis:** OpenStreetMap via arsip **Protomaps (`.pmtiles`) self-hosted** (atribusi wajib di `AttributionControl`: *"© OpenStreetMap contributors"*).

---

## 3. Katalog Koordinat Awal Hotspot (Terverifikasi & Sinkron dengan PRD Lampiran B)

> Seluruh titik memakai sistem koordinat WGS84 (`EPSG:4326`) dan wajib dikonfirmasi ulang oleh Editor di peta mini CMS sebelum status `published`.

### A. Landmark Lintas Puak (Level 0 Overview)
| Nama | Kabupaten/Kota | Latitude | Longitude | Peran di Peta |
|---|---|---|---|---|
| **Danau Toba** (Kawasan Kaldera) | Lintas Toba, Simalungun, Karo, Dairi | `2.6167` | `98.8500` | Landmark bersama Level 0 (`is_cross_puak = true`) |
| **Barus (Kota Tua Fansur)** | Tapanuli Tengah | `2.0124` | `98.3994` | Hotspot sejarah lintas puak pesisir barat (`Fase 1/2`) |

### B. Puak Toba — Target Utama Fase 1 MVP
*Catatan Struktur Samosir:* Pada Level 1, pengguna dapat memilih **Pin Hub Pulau Samosir** (membuka ringkasan pulau & sub-titik) atau langsung menavigasi titik-titik spesifik berikut di Level 2:

| Kandidat Hotspot | Kabupaten | Latitude | Longitude | Kategori Konten Utama |
|---|---|---|---|---|
| **Pusuk Buhit** (Puncak / Sianjur Mula-Mula) | Samosir | `2.6000` | `98.6500` | Sejarah leluhur, marga, wisata alam |
| **Pangururan** (Pulau Samosir) | Samosir | `2.6074` | `98.6959` | Hub marga, adat, sejarah Tano Ponggol |
| **Tomok** (Simanindo, Samosir) | Samosir | `2.6200` | `98.8620` | Sejarah, Makam Sidabutar, Sigale-gale, ulos |
| **Ambarita** (Simanindo, Samosir) | Samosir | `2.6795` | `98.8310` | Batu Parsidangan (*Huta Siallagan*), adat hukum |
| **Bakara / Baktiraja** | Humbang Hasundutan | `2.3211` | `98.8192` | Sejarah Dinasti Sisingamangaraja, marga, lembah |
| **Balige** | Toba | `2.3356` | `99.0653` | Adat, tenun ulos, sejarah, budaya Toba |
| **Laguboti** (Hutatinggi / Komunitas Ugamo Malim) | Toba | `2.3543` | `99.1267` | Sejarah & tradisi Ugamo Malim (*sacred_restricted*) |
| **Tarutung** | Tapanuli Utara | `2.0167` | `98.9688` | Sejarah masuknya Kekristenan/HKBP, marga Silindung |
| **Muara** | Tapanuli Utara | `2.3553` | `98.9239` | Pesisir selatan Toba, marga, lagu, wisata |

### C. Puak Karo (Fase 2)
| Kandidat Hotspot | Kabupaten | Latitude | Longitude | Kategori Konten Utama |
|---|---|---|---|---|
| **Berastagi** | Karo | `3.1928` | `98.5092` | Wisata, kuliner, budaya dataran tinggi Karo |
| **Kabanjahe** | Karo | `3.1106` | `98.5013` | Pusat sejarah & *Merga Silima* Karo |
| **Desa Budaya Lingga** (Simpang Empat) | Karo | `3.1220` | `98.4740` | Rumah adat *Siwaluh Jabu*, *Rakut Sitelu* |
| **Desa Dokan** (Kec. Merek) | Karo | `3.0290` | `98.5460` | Perkampungan adat *Siwaluh Jabu* yang terawat |
| **Air Terjun Sipiso-piso** (Kec. Merek) | Karo | `2.9161` | `98.5194` | Wisata alam tepi utara kaldera Toba (relasi Tongging) |
| **Gunung Sinabung** | Karo | `3.1700` | `98.3920` | Lanskap geografi, sejarah & kearifan lokal Karo |

### D. Puak Simalungun (Fase 2)
| Kandidat Hotspot | Kabupaten/Kota | Latitude | Longitude | Kategori Konten Utama |
|---|---|---|---|---|
| **Pematang Raya** | Simalungun | `2.9590` | `98.8320` | Pusat adat Simalungun, *Tolu Sahundulan* |
| **Pematang Purba** (*Rumah Bolon Purba*) | Simalungun | `2.9061` | `98.7069` | Istana/rumah adat Kerajaan Purba, *Hiou* |
| **Parapat** (Girsang Sipangan Bolon) | Simalungun | `2.6547` | `98.9368` | Pesisir timur Danau Toba, sejarah nasional |
| **Tigaras** (Dolok Pardamean) | Simalungun | `2.7880` | `98.8040` | Pesisir Danau Toba Simalungun |
| **Haranggaol** (Haranggaol Horison) | Simalungun | `2.8710` | `98.6830` | Sejarah pelabuhan lama & panorama Toba utara |
| **Pematangsiantar** | Kota Pematangsiantar | `2.9595` | `99.0687` | Sejarah kota & kuliner *(zona multietnis)* |

### E. Puak Pakpak (Fase 2)
| Kandidat Hotspot | Kabupaten | Latitude | Longitude | Kategori Konten Utama |
|---|---|---|---|---|
| **Salak** (Pusat Suak Simsim) | Pakpak Bharat | `2.5544` | `98.3236` | Pusat adat Pakpak, *Sulang Silima*, *Sapo Jojong*, *Pelleng* |
| **Sidikalang** | Dairi | `2.7548` | `98.3092` | Pusat Suak Keppas/Dairi, *Oles*, kopi & sejarah |
| **Delleng Simpon / Kawasan Mejan** | Pakpak Bharat | `2.5667` | `98.2833` | Lanskap puncak suci & tradisi patung batu *Mejan* |
| **Silalahi / Paropo** (Silahisabungan) | Dairi | `2.7992` | `98.5175` | Wilayah perbatasan barat laut Toba *(irisan Pakpak–Toba)* |

### F. Puak Angkola (Fase 2)
| Kandidat Hotspot | Kabupaten/Kota | Latitude | Longitude | Kategori Konten Utama |
|---|---|---|---|---|
| **Padangsidimpuan** | Kota Padangsidimpuan | `1.3667` | `99.2667` | Pusat kota & budaya Angkola, kuliner, lagu |
| **Sipirok** | Tapanuli Selatan | `1.6039` | `99.2789` | *Bagas Godang Sipirok*, adat *Dalihan Na Tolu* Angkola |
| **Candi Bahal / Portibi** (Padang Bolak) | Padang Lawas Utara | `1.4056` | `99.7306` | Kompleks Candi Bahal I–III (*Kerajaan Pannai*) |

### G. Puak Mandailing (Fase 2)
| Kandidat Hotspot | Kabupaten | Latitude | Longitude | Kategori Konten Utama |
|---|---|---|---|---|
| **Panyabungan** (*Bagas Godang Panyabungan Tonga*) | Mandailing Natal | `0.8314` | `99.5828` | *Bagas Godang*, *Gordang Sambilan*, *Dalian Na Tolu*, *Markobar* |
| **Huta Godang** (Kec. Ulu Pungkut) | Mandailing Natal | `0.5250` | `99.7530` | Perkampungan adat bersejarah Mandailing Julu & *Sopo Godang* |
| **Natal** | Mandailing Natal | `0.5567` | `99.1156` | Jalur perdagangan & sejarah pesisir barat Mandailing |

---

## 4. Pipeline Pengolahan Data Spasial (`services/geodata-cli`)

> Dijalankan sebagai image/CLI batch job terpisah dari runtime Go Worker agar library berat (`GDAL`/`rio-rgbify`/`tippecanoe`) tidak membengkakkan container operasional.

1. **Unduh & Verifikasi DEM:** Ambil tile Copernicus GLO-30 (dan evaluasi FABDEM untuk area berhutan lebat) pada bbox `[97.0, 0.3, 100.5, 4.3]`.
2. **Hydro-Flattening Presisi:** Masking khusus poligon Danau Toba utama (`905 m`) dengan mengecualikan Pulau Samosir (termasuk Danau Sidihoni `1.300 m`) dan Pulau Sibandang.
3. **Reproyeksi & Terrarium Lossless Encoding:** Reproyeksi ke `EPSG:3857` (`gdalwarp`), konversi ke Terrarium RGB (`rio-rgbify`, kuantisasi presisi sub-meter, zoom `z6–z12`, ukuran `512×512`), simpan sebagai **Lossless WebP**, kemas ke `sumut-terrain.<hash>.pmtiles` dengan `go-pmtiles`.
4. **Vector Tiles Batas 6 Puak:** Ekspor `puak.boundary` dari PostGIS (`ST_MakeValid` + simplifikasi per zoom), kemas ke `puak-boundaries.<hash>.pmtiles` via `tippecanoe`.
5. **Distribusi S3 + CDN Immutable:** Unggah dengan nama file ber-hash (`Cache-Control: public, max-age=31536000, immutable`), aktifkan CORS `Allow-Methods: GET, HEAD, OPTIONS`, `Allow-Headers: Range, If-Match`, dan `Expose-Headers: Accept-Ranges, Content-Range, Content-Length, ETag`.
