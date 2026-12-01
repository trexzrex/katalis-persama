# Product Requirements Document: KATALIS MVP

## Product Overview

- **Nama:** KATALIS — Kanal Terpadu Akses Lomba dan Aspirasi Siswa.
- **Ringkasnya:** Website untuk siswa SMK SMAK Makassar menemukan lomba, mengecek bentrok jadwal kelas, dan mengirim aspirasi secara privat.
- **Tujuan rilis:** Uji ketiga fitur dengan 5 siswa sebelum dibuka lebih luas. Peningkatan prestasi lomba tetap menjadi tujuan jangka panjang Persama, bukan ukuran keberhasilan uji coba.
- **Target peluncuran:** Fleksibel. Tanggal ditetapkan setelah uji coba dan kesiapan sekolah serta Webpersama diperiksa.

## Who It's For

- **Pengguna utama:** Siswa SMK SMAK Makassar. Mereka perlu cara sederhana untuk menemukan lomba, mengecek jadwal kelas sebelum mendaftar, dan menyampaikan saran meski tidak sedang berada di dekat kotak aspirasi. Kemampuan teknis dan perangkat yang dipakai peserta uji belum diukur; desain mengutamakan HP.
- **Pengguna pendukung:** Pengurus Persama yang menerbitkan info lomba, petugas sekolah yang meninjau pengajuan internal, dan kepala sekolah atau guru yang ditunjuk untuk menerima aspirasi. Perannya berbeda meski memakai satu panel admin.
- **Cerita contoh (fiktif):** Seorang siswa melihat lomba di KATALIS. Setelah memilih kelas, ia tahu bahwa penyisihan masuk blok lab. Ia melihat alasan bentroknya sebelum mengambil langkah pendaftaran. Di lain waktu, ia mengirim saran fasilitas tanpa mengisi nama dan mendapat konfirmasi terkirim.

## The Problem We're Solving

Siswa saat ini mencari info lomba sendiri, lalu harus mencocokkan jadwal lomba dengan kegiatan sekolah. Jadwal blok dan ujian dapat berbeda antarkelas. Portal penyelenggara memberi informasi dan jalur pendaftaran resmi, tetapi tidak menjawab apakah suatu tanggal bentrok dengan jadwal kelas di SMAK Makassar. Kanal aspirasi online melengkapi kotak fisik, dengan penerima dan akses yang jelas.

Dasar: [riset KATALIS](research-KATALIS.md), berstatus **Partial research**. Sumber publik dan sampel PDF serta Excel diperiksa; cakupan dan revisi jadwal resmi, aturan ujian, serta kondisi layanan Webpersama belum semuanya terverifikasi.

## User Journey

1. **Menemukan KATALIS:** Siswa membuka tautan dari sekolah atau Persama jika kanal distribusi itu disetujui. Halaman awal menawarkan **Lihat Lomba**, **Cek Jadwal**, dan **Kirim Aspirasi**.
2. **Melihat lomba atau kalender:** Siswa membuka detail lomba lalu memilih kelas untuk mencocokkan tanggal wajib hadir, atau membuka kalender blok kelas langsung tanpa memilih lomba.
3. **Memahami hasil:** Siswa melihat tanggal yang bentrok dan alasannya, tanggal yang tidak bentrok menurut jadwal, atau pemberitahuan bahwa data belum cukup. Ia kemudian melihat jalur pendaftaran yang sesuai. Hasil cek bukan izin resmi sekolah.
4. **Mengirim aspirasi:** Siswa membaca siapa penerimanya, mengirim saran tanpa wajib mengisi nama, dan mendapat konfirmasi. Petugas sekolah yang ditunjuk menerima pesan secara privat di panel Webpersama.

## MVP Features

### Must Have for Launch

#### 1. Info dan pendaftaran lomba — P0

- **Apa:** Admin menyediakan dan memperbarui daftar lomba melalui panel Webpersama. Siswa bisa mendaftar lewat penyelenggara atau mengajukan lewat sekolah, sesuai jenis lomba.
- **Cerita pengguna:** Sebagai siswa, saya ingin melihat lomba dan jalur daftar yang benar supaya tahu tindakan berikutnya. Sebagai admin lomba, saya ingin menerbitkan info dari panel yang sudah dipakai.
- **Kriteria penerimaan:**
  - [ ] Admin yang berwenang bisa menerbitkan dan mengubah info; siswa melihat versi yang sudah diterbitkan. Detail memuat penyelenggara, syarat, biaya jika ada, sumber resmi, tenggat daftar, dan tanggal wajib hadir. Tanggal wajib yang belum diketahui ditandai jelas.
  - [ ] Lomba mandiri menampilkan **Buka pendaftaran resmi**. Klik tautan tidak mengubah status menjadi terdaftar. Lomba yang diurus sekolah menampilkan **Ajukan lewat sekolah** dan konfirmasi bahwa pengajuan diterima KATALIS, bukan registrasi resmi penyelenggara.
  - [ ] Pengajuan internal dengan bentrok atau jadwal yang belum bisa dipastikan dapat ditinjau petugas sekolah beserta alasannya. Sistem tidak memberi izin otomatis atau mengabaikan larangan blok lab. Lomba yang sudah ditutup tidak menerima pengajuan baru.

#### 2. Kalender blok dan cek bentrok per kelas — P0

- **Apa:** Siswa memilih kelas dan melihat kalender bloknya, blok yang berlaku hari ini jika datanya tersedia, serta hasil cek tanggal wajib hadir pada detail lomba. Cek memakai jadwal kelas terbaru yang telah disahkan dan diterbitkan; tidak memerlukan sinkron langsung ke sekolah atau AI.
- **Cerita pengguna:** Sebagai siswa, saya ingin melihat kalender kelas dan tanggal lomba yang bentrok supaya bisa menilai jadwal sebelum mendaftar.
- **Kriteria penerimaan:**
  - [ ] Kalender kelas bisa dibuka tanpa memilih lomba. Detail lomba memungkinkan cek dengan memilih kelas. Jika kelas berbeda memiliki jadwal berbeda pada hari yang sama, masing-masing menerima hasil sesuai datanya.
  - [ ] Sistem mengecek setiap tanggal wajib hadir, bukan tenggat daftar. Jika satu saja tanggal masuk blok lab kelas tersebut, dari tanggal mulai sampai tanggal selesai termasuk hari tanpa praktikum, hasil lomba **Bentrok — blok lab** dan tanggalnya ditampilkan.
  - [ ] Jika tidak ada bentrok yang diketahui tetapi salah satu tanggal tidak memiliki data yang cukup, hasilnya **Belum bisa dipastikan**. Jika bentrok sudah diketahui dan hari lain belum terverifikasi, tampilkan keduanya. Hanya jika semua tanggal tercakup dan tidak bertabrakan dengan aturan yang disepakati, tampilkan **Tidak bentrok menurut jadwal** dan keterangan **Bukan izin resmi sekolah**.
  - [ ] Versi atau tanggal pembaruan jadwal terlihat. Setelah revisi diterbitkan, pengecekan berikutnya memakai versi baru. Pengajuan internal yang hasilnya berubah ditandai untuk peninjauan ulang, bukan dianggap disetujui atau dihapus otomatis.
  - [ ] Uji mencakup lomba dengan beberapa tanggal, hari pertama dan terakhir blok lab, hari tanpa praktikum di dalam blok, kelas lain dengan jadwal berbeda, dan data kosong. Cakupan larangan ujian tidak ditebak; aturan dan contoh uji diperbarui setelah dikonfirmasi sekolah.

#### 3. Kanal aspirasi privat — P0

- **Apa:** Siswa dapat mengirim saran umum melalui formulir privat. Nama tidak wajib; ini tidak berarti sistem menjanjikan anonimitas penuh. Penerima adalah kepala sekolah atau guru yang ditunjuk.
- **Cerita pengguna:** Sebagai siswa, saya ingin menyampaikan saran tanpa wajib mengisi nama dan tahu pesan sampai ke petugas yang tepat.
- **Kriteria penerimaan:**
  - [ ] Formulir menjelaskan siapa yang menerima pesan dan menyediakan jalur sekolah yang sudah diverifikasi untuk laporan sensitif atau mendesak. Pesan valid tanpa nama bisa dikirim. Konfirmasi muncul setelah sistem menerima pesan; ketika gagal, tampilkan cara mencoba lagi.
  - [ ] Isi pesan masuk ke petugas sekolah yang ditunjuk dalam panel yang sama. Pengurus lomba dan pengguna lain tanpa izin tidak bisa membaca isi, baik dari layar maupun dari layanan data yang dipakai aplikasi.
  - [ ] Isi tidak ditampilkan ke publik atau disalin ke log aplikasi. Petugas, aturan penyimpanan, dan jalur rujukan harus disepakati sekolah sebelum menerima pesan nyata. Uji coba memakai pesan fiktif.

### Nice to Have (If Time Allows)

Belum ada fitur tambahan yang disepakati untuk MVP. Selesaikan ketiga fitur P0 dan uji aksesnya terlebih dahulu.

## Out of Scope (Not in MVP)

- **Lampiran aspirasi, pelacakan status oleh siswa, dan notifikasi otomatis.** Tinjau setelah alur kirim dan tindak lanjut dasar berjalan.
- **Registrasi otomatis ke portal penyelenggara dan pembayaran di KATALIS.** Gunakan jalur resmi atau pengajuan sekolah.
- **Sinkronisasi otomatis kalender sekolah dan pemberian izin otomatis.** MVP menghitung dari jadwal yang telah diterbitkan, dan keputusan izin tetap di sekolah.
- **Panel admin kedua, database produksi kedua, dan fitur AI di produk.** Tidak diperlukan untuk ruang lingkup yang disepakati.

## How We'll Know It's Working

### Launch Success Metrics (First 30 Days)

Ukuran berikut berlaku pada **uji coba awal sebelum rilis luas**; tidak menetapkan tenggat kalender baru.

| Metrik | Target | Cara mengukur |
|---|---|---|
| Siswa menyelesaikan alur lomba tanpa bantuan | Minimal **4 dari 5 siswa** | Amati apakah masing-masing menemukan lomba, mengecek jadwal kelasnya, dan memilih jalur daftar yang benar. |
| Aspirasi terkirim dan akses privat | **Semua aspirasi uji** sampai ke petugas yang ditunjuk; **tidak ada isi yang dapat dibaca pengurus lomba** | Kirim pesan fiktif, verifikasi penerimaan dengan peran petugas, lalu uji akses dengan peran pengurus lomba. |

### Growth Metrics (Months 2-3)

Belum ditetapkan. Gunakan hasil uji awal untuk memilih ukuran adopsi. Jangan mengukur kontribusi terhadap jumlah piala tanpa data yang mendukung.

## Look & Feel

- **Arah visual:** Bersih, minimalis, dan mudah dipakai di HP. Gunakan folder `webpersama` sebagai referensi utama untuk warna dan identitas visual. Warna spesifik diambil setelah melihat proyek, bukan ditebak dalam PRD ini.
- **Prinsip:** Tiga aksi utama mudah ditemukan; alasan bentrok terbaca dalam teks, bukan hanya warna; tampilan kalender dan formulir tetap bisa digunakan dengan layar sempit dan navigasi keyboard.
- **Layar utama:** Beranda; daftar/detail lomba; kalender blok per kelas; formulir dan konfirmasi aspirasi; menu KATALIS di panel Webpersama yang sudah ada, sesuai hak masing-masing peran.

### Simple Wireframe

```text
KATALIS
Temukan lomba, cek jadwal kelas, dan sampaikan aspirasi.

Lihat Lomba
Cek Jadwal
Kirim Aspirasi
```

## Technical Considerations

- **Platform:** Website anak Webpersama. Utamakan HP dan dukung desktop. Gunakan aksesibilitas WCAG 2.1 AA sebagai target desain dan verifikasi alur utama; jangan mengklaim patuh sebelum diuji. Target waktu muat dan kapasitas concurrent ditentukan setelah perangkat, jaringan, serta kuota yang relevan diketahui.
- **Integrasi:** Satu database produksi dan satu panel admin Webpersama. Stack, alamat, mekanisme login siswa, jalur akses data, dan pemilik migrasi dibahas di Part 3. Akses melalui server Webpersama merupakan rekomendasi riset, belum keputusan teknis.
- **Privasi:** Minimalkan data siswa, batasi akses di server, dan jangan gunakan data produksi untuk uji coba. Sekolah menetapkan prosedur akses, retensi, penghapusan, dan rujukan laporan sebelum pengumpulan data nyata.

## AI / Automation Scope

Tidak ada fitur AI di produk. AI hanya membantu pengembangan. Cek tanggal memakai data dan aturan yang dapat diperiksa. Provider AI produk, akses data AI, dan evaluasi model tidak berlaku. Jangan gunakan data siswa nyata sebagai masukan AI pengembangan.

## Quality Standards

- Jangan rilis fitur yang belum berjalan, teks contoh, atau status keliru yang bisa dianggap sebagai izin resmi.
- Untuk jadwal kosong atau layanan bermasalah, tampilkan pesan yang sesuai dan tindakan berikutnya; jangan menampilkan tanggal seolah bebas.
- Periksa layar HP, keyboard, fokus, label formulir, keterbacaan, serta akses sesuai peran sebelum peluncuran.

## Budget & Constraints

- **Biaya pembangunan dan operasional tambahan:** target Rp0. Kuota dan penagihan Webpersama perlu diverifikasi sebelum pilot online. Biaya lomba eksternal bukan biaya operasional KATALIS dan harus ditampilkan jika ada.
- **Jadwal:** fleksibel. Peluncuran bergantung pada kesiapan ketiga fitur, data dan petugas sekolah, serta layanan Webpersama.
- **Pengelola:** Persama SMK SMAK Makassar dengan peran terkait dari sekolah dan Webpersama. Jumlah tim dan penanggung jawab rinci masih TBD.

## Open Questions & Assumptions

- **Kurikulum:** Apa jadwal terbaru yang disahkan, kode dan cakupan tiap kelas termasuk semester genap, dan siapa yang menerbitkan pembaruan? Apakah kalender kelas boleh diakses tanpa akun?
- **Aturan izin:** Apakah larangan ujian berlaku hanya pada tanggal ujian atau satu minggu? Siapa yang berwenang memberi izin dan apakah ada pengecualian resmi? Larangan sepanjang blok lab sudah disepakati untuk PRD.
- **Pendaftaran:** Apakah siswa perlu login untuk pengajuan internal, data minimum apa yang dibutuhkan, dan siapa petugas peninjaunya?
- **Aspirasi:** Siapa guru atau petugas yang ditunjuk, jalur cadangan dan rujukan apa yang berlaku, dan bagaimana sekolah menetapkan retensi serta penanganan data anak?
- **Webpersama:** Apa stack, alamat, kuota dan penagihan, cara akses data, lingkungan uji, serta pemilik perubahan struktur database?
- **Uji coba:** Kanal membagikan tautan, perangkat yang mewakili siswa, serta siklus perbaikan belum ditetapkan. HP diprioritaskan sebagai arah desain, bukan klaim hasil survei perangkat.

## Launch Strategy (Brief)

- **Uji terbatas:** 5 siswa, pengurus lomba, dan petugas penerima aspirasi. Gunakan skenario lomba dan aspirasi fiktif di lingkungan uji. Cocokkan sampel jadwal terhadap referensi sekolah yang disetujui.
- **Umpan balik:** Catat penyelesaian tugas tanpa bantuan, bagian yang membingungkan, hasil kirim, dan akses sesuai peran. Jangan gunakan aspirasi nyata sebagai bahan pengujian.
- **Perluasan:** Perbaiki temuan, ulangi uji terkait, lalu buka lebih luas setelah petugas, jadwal, privasi, dan kuota dinyatakan siap oleh pihak yang bertanggung jawab.

## Definition of Done for MVP

- [ ] Ketiga fitur P0 dan kriteria penerimaan dipenuhi lewat alur normal siswa maupun petugas.
- [ ] Uji jadwal sesuai kelas, ketidakpastian data, revisi, dan larangan sepanjang blok lab lulus.
- [ ] Target uji 4 dari 5 siswa tercapai; semua pesan aspirasi fiktif sampai dan akses pengurus lomba ditolak.
- [ ] Alur utama diuji di perangkat yang disepakati, termasuk kondisi gagal dan akses keyboard. Portal resmi dan pengajuan sekolah menampilkan status yang berbeda.
- [ ] Data jadwal, jalur bantuan sekolah, peran petugas, privasi, dan cara rilis telah disetujui. Kapasitas dan biaya tambahan diverifikasi sebelum rilis.

## Next Steps

Setelah PRD disetujui, susun Technical Design untuk integrasi Webpersama, model data jadwal, hak akses, dan lingkungan uji. Selesaikan pertanyaan kebijakan dengan pihak sekolah sebelum mengunci aturan dan memproses data nyata.

---
*Dibuat: 30 November 2026.*

*Status: Draf untuk ditinjau sebelum Technical Design.*

---
## Handoff Context
<!-- Ringkasan untuk tahap Tech Design. Jangan hapus. -->
- Stage: prd
- App name: KATALIS
- User level: A (vibe-coder)
- Target platform: web, mengutamakan HP
- Budget: Rp0 biaya tambahan; kuota dan penagihan belum diverifikasi
- Timeline: fleksibel, tanpa tenggat tetap
- AI in product scope: no; AI hanya membantu pengembangan
- Research status: Partial research; sumber publik dan sampel PDF/Excel diperiksa; data resmi terbaru dan kondisi Webpersama belum dikonfirmasi penuh
- Constraints: website anak Webpersama; satu database produksi dan satu panel admin; lindungi data siswa; visual merujuk Webpersama, tetap bersih dan minimalis
- Decisions: admin menyediakan lomba; tautan resmi atau pengajuan sekolah sesuai jenis lomba; kalender blok bisa dibuka langsung per kelas dan dipakai dari detail lomba; cek seluruh tanggal wajib hadir dari jadwal disahkan; dilarang ikut lomba sepanjang blok lab; bentrok pengajuan internal ditinjau petugas; hasil tidak bentrok bukan izin; aspirasi tanpa nama wajib dan dengan konfirmasi, isi hanya untuk petugas sekolah yang ditunjuk; uji coba 5 siswa dan pesan fiktif
- Open questions: jadwal resmi, kode kelas dan aturan ujian; pemberi izin dan pengecualian resmi; login dan data pengajuan; penerima, retensi dan rujukan aspirasi; stack, akses database, alamat, kuota dan pemilik migrasi Webpersama
- Source files: docs/research-KATALIS.md → docs/PRD-KATALIS-MVP.md

```json
{
  "schemaVersion": 1,
  "documentType": "prd",
  "appName": "KATALIS",
  "oneLiner": "Website untuk siswa SMK SMAK Makassar menemukan lomba, mengecek bentrok jadwal kelas, dan mengirim aspirasi secara privat.",
  "targetUsers": "Siswa SMK SMAK Makassar; pengurus Persama dan petugas sekolah sebagai pengguna pendukung.",
  "phase": "Foundation",
  "mustHave": [
    "Info dan pendaftaran lomba lewat tautan resmi atau pengajuan sekolah",
    "Kalender blok per kelas dan cek bentrok tanggal wajib hadir lomba",
    "Kanal aspirasi privat dengan konfirmasi penerimaan dan akses petugas sekolah"
  ],
  "niceToHave": [],
  "notInMvp": [
    "Lampiran aspirasi, pelacakan status oleh siswa, dan notifikasi otomatis",
    "Registrasi otomatis ke penyelenggara dan pembayaran di KATALIS",
    "Sinkronisasi otomatis kalender sekolah dan pemberian izin otomatis",
    "Panel admin kedua, database produksi kedua, dan fitur AI di produk"
  ],
  "successMetrics": [
    "Minimal 4 dari 5 siswa dapat menemukan lomba, mengecek jadwal kelasnya, dan memilih jalur daftar yang benar tanpa bantuan.",
    "Semua aspirasi uji fiktif sampai ke petugas yang ditunjuk dan tidak ada isi yang dapat dibaca pengurus lomba."
  ]
}
```
