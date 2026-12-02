# Panduan Editorial CMS, Etika Budaya, & Kepatuhan Hak Cipta (`CMS-EDITORIAL-AND-CULTURAL-GUIDE.md`)

**Versi:** 0.2 (Audit-Hardened · Unicode & UU Hak Cipta Terverifikasi) · **Tanggal:** 2 Desember 2026  
**Audiens:** Tim Konten, Editor, Reviewer Adat/Akademisi, Admin CMS, & Developer  
**Dokumen Terkait:** [PRD v0.3](./PRD-Tanah-Batak-v0.2.md) · [Design System](./DESIGN-SYSTEM.md)

---

## 1. Alur Kerja Editorial, Revisi Live, & Matriks RBAC (`F-09`, `F-26`)

### A. Alur Konten Baru (`content_items` + `puak` + `places`)
```
[Editor: Buat/Edit] -> status = 'draft', verification_status = 'unverified'
        | (Wajib: >= 1 content_sources, lokasi/puak valid, metadata lisensi media)
        v
[Editor: Ajukan Review] -> status = 'review', verification_status = 'pending'
        |
        +---(Reviewer Tolak: Wajib review_note)---> kembali ke 'draft'
        |
        v (Reviewer Independen: Setujui Sumber & Isi + isi expert_verifier_name jika tokoh eksternal)
status = 'review', verification_status = 'verified'
        |
        v (Admin: Publish + Trigger Outbox + Invalidasi Cache & Search)
status = 'published'  <===(Takedown Darurat oleh Admin)===>  status = 'archived'
```

### B. Alur Revisi Konten Live (`content_revisions`)
1. Mengedit entitas yang sudah `published` **dilarang** mengubah baris tabel live secara langsung. Sistem membuat entri revisi di `content_revisions` (`status = 'draft'`, maksimal 1 revisi aktif per `content_id`).
2. `payload_snapshot` menyimpan isi kolom teks sekaligus daftar ID relasi (`source_ids`, `place_ids`, `puak_ids`, `media_ids`) yang divalidasi oleh Zod sebelum masuk ke `review`.
3. Ketika revisi disetujui `Reviewer` (`status = 'verified'`) dan di-publish `Admin`, server secara atomik (dalam 1 transaksi DB) menyalin `payload_snapshot` & relasi ke tabel live, menandai revisi lama sebagai `'superseded'`, dan mencatat event ke `outbox_events` + `audit_logs`.
4. **Rollback:** `Admin` dapat mengembalikan konten ke versi `content_revisions` terdahulu yang telah terverifikasi.

### C. Aturan Wajib CMS
- **No Self-Approve Ketat:** `Reviewer` tidak boleh memverifikasi entitas/revisi jika `reviewer.id` sama dengan `created_by`, `updated_by`, atau kontributor aktif mana pun pada `content_revisions.changed_by`.
- **Re-publish Pasca-Takedown:** Konten yang di-`archived` akibat komplain hak cipta/adat hanya boleh tayang kembali setelah diperbaiki melalui alur `review` & `verify` ulang.
- **Anti-Silsilah Orang Hidup:** Form CMS untuk `clans` dan `figures` mewajibkan centang deklarasi editorial bahwa materi **tidak memuat data pribadi atau silsilah individu yang masih hidup**.

---

## 2. Panduan Terminologi 6 Puak & 5 Varian Surat Batak

Tim konten dan antarmuka UI **wajib menghindari Toba-sentrisme** dan memakai istilah lokal yang akurat:

| Puak | Istilah Klen/Marga | Sistem Kekerabatan Inti | Rumah Adat Khas | Varian Aksara (`script_variant`) | Nama Pembunuh Vokal & Kode Unicode |
|---|---|---|---|---|---|
| **Toba** | Marga | *Dalihan Na Tolu* (Hula-hula, Dongan Tubu, Boru) | *Ruma Bolon & Sopo* | `toba` | *Pangolat* (`U+1BF2`) |
| **Karo** | **Merga** (lk) / **Beru** (pr) | **Rakut Sitelu** (*Kalimbubu, Senina/Sembuyak, Anak Beru*) + *Tutur Siwaluh* | *Siwaluh Jabu* | `karo` (*Surat Karo*) | *Pengokal / Pĕnĕngĕn* (**`U+1BF3`** *Panongonan*) |
| **Simalungun** | Marga | **Tolu Sahundulan** (*Tondong, Sanina, Anak Boru*) + *Lima Saodoran* | *Rumah Bolon Simalungun* | `simalungun` (*Surat Timur*) | *Panongonan* (**`U+1BF3`**) |
| **Pakpak** | Marga | **Sulang Silima** (*Perisang-isang, Pertulan Tengah, Perekor-ekor, Berru, Puang*) | **`Sapo Jojong`** (*Rumah Jojong*) | `pakpak` (*Surat Dairi*) | *Pangolat* (`U+1BF2`) |
| **Angkola** | Marga | *Dalihan Na Tolu* (*Mora, Kahanggi, Anak Boru*) | *Bagas Godang* | `mandailing` *(Label UI: "Surat Angkola-Mandailing")* | *Pangolat* (`U+1BF2`) |
| **Mandailing** | Marga | **Dalian Na Tolu** (*Mora, Kahanggi, Anak Boru*) | *Bagas Godang & Sopo Godang* | `mandailing` | *Pangolat* (`U+1BF2`) |

### Aturan Penulisan Identitas, Silsilah, & Kepercayaan
- **Silsilah (`F-16`):** Tidak semua tradisi puak menisbatkan asal-usulnya kepada *Si Raja Batak* (mis. tradisi *Merga Silima* Karo atau tradisi lokal di Mandailing/Simalungun). Silsilah dibuat per rumpun tradisi dengan sumber rujukan yang jelas.
- **Sejarah Keagamaan:** Sajikan secara seimbang sejarah kepercayaan asli (**Ugamo Malim / Parmalim**, **Pemena**), masuknya **Islam** (jejak Barus, Mandailing, Angkola, Pakpak, Karo), dan masuknya **Kekristenan** (Zending/HKBP, Katolik, GBKP, GKPS, dll.).
- **Sensitivitas Identitas Kultural:** Hormati perbedaan wacana identitas kultural secara netral dan historis, tidak hanya pada sebagian masyarakat **Mandailing & Angkola**, tetapi juga diskursus identitas kultural di sebagian komunitas **Karo**, **Pakpak**, maupun **Simalungun**.

### Catatan Teknis Wajib 5 Varian Surat Batak (Unicode `U+1BC0–U+1BFF`)
Konverter aksara (`F-22`) wajib menangani detail ortografi berikut:
1. **Pembunuh Vokal Berbeda Code Point:** Karo dan Simalungun sama-sama memakai **`U+1BF3` (`BATAK PANONGONAN`)**, sedangkan Toba, Pakpak, Angkola, dan Mandailing memakai **`U+1BF2` (`BATAK PANGOLAT`)**.
2. **Tanda Tompi & Varian Huruf Kunci:**
   - **`U+1BE6` (`BATAK SIGN TOMPI`)** wajib didukung untuk ortografi Angkola–Mandailing (mengubah bunyi *Ha* `U+1BC4` → *Ka*, *Sa* `U+1BDA` → *Ca*, *Pa* → *Fa*, *Ba* → *Wa/Va*).
   - Perbedaan huruf regional lainnya: *Simalungun A* (`U+1BC1`), *Simalungun Ha* (`U+1BC3`), *Mandailing Ha* (`U+1BC4`), *Karo Ba* (`U+1BC6`), *Simalungun Pa* (`U+1BC8`), *Mandailing Na* (`U+1BCA`), *Pakpak Wa* (`U+1BCD`), *Southern/Northern Ta* (`U+1BD6`/`U+1BD7`), *Mandailing Sa* (`U+1BDA`), *Karo Ca/Nda/Mba* (`U+1BE1`–`U+1BE3`), *Pakpak E* (`U+1BE8`), *Karo I* (`U+1BEB`), *Karo O* (`U+1BED`), *Haboritan Simalungun* (`U+1BEF`), serta konsonan penutup mandiri `-ng` (`U+1BF0`) dan `-h` (`U+1BF1`) yang tidak memakai virama.
3. **Logical Backing Order vs Visual Order:** Di Unicode, konverter wajib menulis **urutan logis** (konsonan → *anak ni surat* vokal → *pangolat/panongonan* di suku kata tertutup). Jangan pernah memanipulasi urutan stream karakter secara visual, karena penataan glif visual sudah ditangani otomatis oleh *HarfBuzz / Universal Shaping Engine*.

---

## 3. Matriks Kepatuhan UU Hak Cipta No. 28/2014 & UU PDP No. 27/2022

### A. Aturan Lagu Daerah (`songs`)
Perlindungan ciptaan lagu berlaku **seumur hidup Pencipta + 70 tahun setelah wafat** (Pasal 58); **Hak Terkait rekaman suara** dan **pelaku pertunjukan** berlaku **50 tahun** sejak fiksasi/pertunjukan (Pasal 23–25 & 63).

| Status (`copyright_status`) | Syarat Audit Data Wajib di DB | Apa yang Boleh Ditampilkan |
|---|---|---|
| `public_domain` | `composer_death_year` & `lyricist_death_year` terisi (`tahun_sekarang - tahun_wafat > 70`), serta `recording_year` bebas hak terkait | Metadata + transkrip lirik + audio + atribusi pencipta (hak moral abadi) |
| `traditional_ebt` | Lagu rakyat anonim (*Ekspresi Budaya Tradisional*, Pasal 38) + sumber; jika ada audio, wajib rekaman milik sendiri dengan izin tertulis penyanyi/pemusik | Metadata + lirik tradisional + audio berizin (dilarang memakai MP3 rekaman komersial tanpa izin produser) |
| `licensed` | `written_permission_ref` + `rights_holder` + `license_expires_at` (jika berbatas waktu) | Sesuai batas izin tertulis |
| `metadata_link_only` | Default untuk lagu berhak cipta tanpa izin (karya era modern/klasik pasca-1950an). Constraint DB mengunci `lyrics_public IS NULL AND media_id IS NULL`. | **Hanya metadata faktual** + tautan/embed **kanal resmi pemegang hak** (`official_url` divalidasi Reviewer, tolak video *re-upload* ilegal). |

### B. Media, Hak Potret (Pasal 12), & UU PDP No. 27/2022
- Setiap unggahan media wajib mengisi `license_type`, `attribution`, `written_permission_ref` (jika `written_permission`), `license_expires_at` (opsional), dan `is_sensitive`. Foto individu hidup wajib memiliki persetujuan subjek (*model release*).
- **Privasi Pelapor (`correction_reports.reporter_email`):** Data email hanya dipakai untuk memberi kabar penyelesaian koreksi, **disamarkan (*masked*) dari log aplikasi**, dan otomatis dianonimkan/dihapus (`NULL`) **90 hari setelah tiket berstatus `resolved`/`rejected`** sesuai prinsip minimalisasi data UU PDP No. 27/2022.

---

## 4. Pedoman Konten Sakral & Sensitif (`sensitivity`)

| Tingkat (`sensitivity`) | Contoh Topik | Aturan Penulisan & Tampilan UI |
|---|---|---|
| `public` | Kuliner, lanskap alam, biografi umum | Ditampilkan normal. |
| `culturally_sensitive` | Perbedaan versi silsilah marga, dinamika identitas | Catatan konteks variasi & sumber berimbang. |
| `sacred_restricted` | **Ugamo Malim / Parmalim**, tata upacara **Mangokal Holi**, **Erpangir Ku Lau**, isi naskah sakral **Pustaha Laklak** | 1. Wajib konsultasi pemuka terkait (`expert_verifier_name`).<br>2. Dilarang istilah peyoratif.<br>3. Dilarang foto/video jenazah, kerangka, atau ruang ritual tertutup tanpa persetujuan tertulis (`media.is_sensitive = true` + `written_permission_ref`).<br>4. UI menampilkan banner penafian, media sensitif tertutup di balik konfirmasi klik, dan **dilarang masuk `og:image`** SSR. |

---

## 5. SOP Penanganan Laporan Koreksi (`F-26`)

1. **Triase (`<= 3 hari kerja`):** Admin meninjau tiket `open` di `/admin/corrections` → ubah ke `in_review`.
2. **Eskalasi Darurat (`<= 24 jam`):** Laporan hak cipta/keberatan sakral/privasi langsung memicu `Admin` mengubah `content_items.status = 'archived'` sementara selama pemeriksaan.
3. **Resolusi (`<= 7 hari kerja`):** Reviewer memverifikasi bukti (`reference_url` / narasumber); jika valid, Editor membuat revisi di `content_revisions`, Reviewer memverifikasi, Admin mem-publish, lalu menutup tiket (`resolved`/`rejected`) beserta `resolution_note`.
