# Memory — KATALIS

## Status saat ini

- Katalog dan kalender Gasal sudah terbit. Login siswa memakai NIS terdaftar yang aktif di kedua kolom; akun langsung terbuka dan tidak menyediakan fitur ganti sandi.
- Revisi desain **Kelola akun** menampilkan **Tambah nomor telepon** dan **Ganti kata sandi** bagi sesi valid. Ini tampilan saja: kolom dan tombol simpan nonaktif, tanpa penyimpanan atau perubahan kontrak login NIS. Bantuan kata sandi tetap melalui petugas sekolah.
- **Agenda sekolah** di Kalender memakai dropdown utama dan dropdown per bulan yang tertutup saat halaman dibuka. Agenda lintas bulan masuk ke bulan tanggal mulai dan tetap menampilkan rentang tanggal lengkap. Baris sumber di bagian Agenda dihapus; keterangan cakupan, filter, dan peringatan perbedaan jadwal tetap ada.
- Kalender memisahkan kartu agenda per bulan dari satu daftar **Jadwal kelas bulan ini**. Bulan yang terlihat menentukan isi jadwal kelas. Judul aksesibel Agenda diposisikan di dalam bagiannya agar tidak memperpanjang gulir dokumen di luar area konten.
- Jalankan `npm run dev` di `webpersama-anak`, lalu buka `http://127.0.0.1:3100`. Data contoh ada di `lib/competitions.ts`. Mode uji lokal juga membaca lomba terbit dari panel Webpersama (`3101`) dengan PostgreSQL uji loopback (`55431`); lihat [cara menjalankan](agent_docs/tech_stack.md#integrasi-katalog-uji-lokal).
- Pengguna meminta jadwal asli untuk semua tingkat. Di lingkungan lokal, `/kalender` menampilkan peta blok gasal dan agenda tahunan dari lampiran. Pengguna mengonfirmasi sekolah belum menerbitkan peta blok per kelas genap.
- [KATALIS Production](https://katalis-persama.vercel.app/) mewajibkan login. [Paket Gasal](agent_docs/tech_stack.md#kalender-gasal-publik) disimpan di pengaturan server Production; lampiran dan ekstraksi lokal tetap di luar Git. Belum ada peta blok Genap resmi.
- Simulasi pengajuan lewat sekolah hanya tersedia di development dengan database loopback dan data fiktif. Hasil per tahap dibaca dari catatan pertama yang tersimpan. [Hasil dan cara uji](agent_docs/testing.md#simulasi-pengajuan-lewat-sekolah).
- 2 Desember 2026 — Pengguna memilih memeriksa perubahan langsung di Production dengan akun nyata yang berwenang. `/demo` dan sakelar simulasi Production dihapus dari kedua proyek. Empat akun fiktif yang ditandai dinonaktifkan; 953 akun siswa tetap aktif. `/akun` tersedia; formulir pengajuan masih tertutup sampai pengajuan lomba resmi siap. [Status Production](agent_docs/tech_stack.md#pengajuan-di-production).

## Keputusan yang perlu dibawa ke sesi berikutnya

- 3 Desember 2026 — Akses KATALIS wajib login, termasuk beranda, katalog, detail lomba, dan kalender. Cek bentrok tetap tersedia sebelum mengajukan. Kalender yang tersedia tetap Gasal; jadwal Genap belum bisa dipastikan.
- 3 Desember 2026 — Pilot tanpa kode sekali pakai. Rencana alur: siswa login dan cek jadwal, kirim, lihat status **Menunggu keputusan sekolah**; peninjau yang ditunjuk menindaklanjuti offline, mencatat **Disetujui sekolah** hanya setelah izin, lalu menghubungi siswa secara pribadi. Tenggat usulan pilot CRYSTAL: 3 Desember 2026 pukul 12.00 WITA; belum terbit.
- 2 Desember 2026 — Entri OKTAN ITB 2027 (`oktan-itb-2027`) hanya data uji katalog, bukan lomba resmi. Pengajuan sekolah versi awal meminta nama lengkap dan kelompok kelas, menyimpan satu kiriman per akun per lomba, dan memberi bukti penerimaan. Sekolah memutuskan izin di luar KATALIS. Pengajuan baru dibuka per lomba resmi dengan tenggat WITA dan petugas yang ditunjuk.
- 30 November 2026 — KATALIS website siswa terpisah dengan Next.js dan TypeScript. Server Webpersama memegang aturan, panel Payload, dan PostgreSQL. Visual mengacu Webpersama, bersih dan minimalis, mengutamakan HP.
- 30 November 2026 — Admin mengisi lomba satu per satu. Petugas menerbitkan kalender semester di panel yang sama. Periksa tiap tanggal ke versi yang berlaku untuk kelas dan tanggal tersebut. Kalender belum terbit berarti belum pasti; seluruh blok lab bentrok.
- 30 November 2026 — OpenCode dipakai untuk menulis kode dan menjelaskan cara kerja serta cara uji. Tidak ada AI di produk. Target Rp0 biaya tambahan; waktu fleksibel.
- 30 November 2026 — Contoh katalog: tenggat 5 Desember 2026, penyisihan 10 Desember 2026, final 14 Januari 2027. Tanggal wajib hadir yang kosong tampil **Belum diumumkan**. Status ini berbeda dari hasil cek bentrok **Belum bisa dipastikan** yang direncanakan untuk MVP.
- 1 Desember 2026 — Tambah **Tantangan Poster Sains** untuk menguji hasil cek tiga kelompok pada tanggal lomba yang sama. Alasan **Belum bisa dipastikan** menjelaskan kekurangan data jadwal. Catatan tentang izin tampil hanya pada hasil **Tidak bentrok menurut jadwal**.
- Rilis KATALIS mengikuti arahan terbaru: uji lokal, push ke `trexzrex/katalis-persama`, rilis langsung ke Production, lalu cek domain publik. Dokumen sekolah dan hasil ekstraksi privat tetap lokal.
- 30 November 2026 — Pengguna memilih **Portal editorial terang** untuk menggantikan Poster KATALIS dan kartu lama. Beranda memakai judul serif rata kiri dan tombol hijau Webpersama; katalog memakai baris bergaris tipis berlabel **Contoh**; detail memisahkan tenggat dari daftar tanggal wajib hadir. Referensi: [Hero Minimalism](https://21st.dev/@lyanchouss/components/hero-minimalism) dan [Changelog List](https://21st.dev/@shadcnstore/components/changelog-4). CSS lokal, tanpa dependensi baru.

## Audit situs publik — 1 Desember 2026

- Tiga subagent mengaudit fungsi, merancang UI, dan mengevaluasi alur siswa secara terpisah. Temuan diteruskan ke perancang, lalu rancangan V2 ditinjau ulang dan disetujui pengguna.
- V2 membedakan pilihan formulir yang belum dikirim dari hasil cek terakhir. Edge dapat memulihkan pilihan belum dikirim ketika kembali ke halaman yang disimpan, bahkan dengan `autocomplete="off"`; hasil dan navigasi kalender tetap memakai pilihan yang dikirim.
- Rancangan mempertahankan Portal Editorial Terang dan GET native. Hasil valid menampilkan kelompok dan alasan per tanggal; tautan tidak valid membuka pesan yang dapat difokuskan sebelum pemilih. Tautan kalender menyebut semester tujuan dan hasil cek menyebut edisi sumber untuk tanggal yang memakainya.
- Kalender bulanan memakai navigasi dan tautan tanggal tanpa bergantung pada JavaScript. Penanda beda sumber diturunkan dari irisan tanggal; tampilan tanpa kelompok hanya menandai irisan yang berlaku bagi semua kelompok. Paket publik tetap Gasal saja.

## Persiapan pilot V2 — 2 Desember 2026

- Pemeriksaan Production sebelum pilot: axe-core pada enam tampilan dan tiga ukuran, emulasi sentuh pada 320/390 CSS px, serta keyboard tanpa JavaScript pada 320 CSS px lulus untuk skenario yang diperiksa. [Panduan pilot V2](agent_docs/pilot-katalis-v2.md) siap untuk uji lima siswa, HP fisik, dan pembaca layar. Target tahap ini mengukur katalog dan cek jadwal contoh; pendaftaran dan aspirasi perlu uji terpisah setelah tersedia.
- Pengguna melaporkan lima siswa menyelesaikan tugas Poster, lalu menjawab “oke semua bisa” setelah perbedaan antara 0/5 dan 5/5 mandiri dijelaskan. Catatan sementara dikoreksi menjadi **5/5 mandiri** menurut pembacaan konfirmasi itu (target 4/5). Rincian hasil siswa untuk Kalender/Kimia, perangkat fisik, dan pembaca layar belum dicatat. Lihat [hasil pilot](agent_docs/testing.md#hasil-pilot-v2).

## Integrasi katalog setelah pilot

- Uji ulang katalog lokal dari Webpersama dengan data fiktif lulus: entri terbit muncul di katalog KATALIS, detail memiliki tautan simulasi, dan cek bentrok berfungsi. Entri simulasi tidak muncul di katalog publik dan URL detailnya mengembalikan 404 di Production.
- Server dev KATALIS yang sudah berjalan pada port 3100 mengalami `Panic in async function` di halaman detail. Uji browser berhasil pada salinan lokal dengan `next dev --webpack`, tanpa mengubah kode aplikasi atau server yang sudah berjalan.
- Pengguna mengizinkan rilis langsung ke Production tanpa Preview. Webpersama dirilis dari commit `57f78a5` pada repo `trexzrex/persama-web`; KATALIS dari `3872d9e`. Kedua commit sudah di `main`. Perubahan lain di checkout Webpersama lokal tetap terpisah.
- Migrasi tambahan lulus pada pemulihan skema lokal tanpa baris pengguna, lalu diterapkan ke Production. Cadangan skema dan data aplikasi disimpan lokal di luar repo. Deployment rilis integrasi awal: Webpersama `dpl_67hK3eFbLB76GLCS3RyddvgERt77`, KATALIS `dpl_4CdZkJHEdF9uYsnVNuUd4wJx4BV5`. Deployment sebelum integrasi masing-masing `dpl_9RH53ShhEnM4PQM3in5gjpXKRtq5` dan `dpl_8svFSVsoSpeMpHRnUotgWq6cnfA5`.
- Pada rilis awal, katalog publik belum berisi lomba nyata dan API hanya menampilkan jalur mandiri yang sudah terbit. API Webpersama meminta kredensial katalog khusus. Akun Inti yang ditetapkan dapat mengelola koleksi **Lomba KATALIS**. Tanpa login, katalog, contoh Poster, dan kalender Gasal diuji di 320/390/1280 px dengan JavaScript dimatikan. Kuota efektif pemakaian rutin belum diukur.
- Perbaikan jalur sekolah: katalog dan detail menampilkan lomba terbit dari kedua jalur. Entri sekolah berlabel **Pendaftaran: Lewat sekolah** dan detail menyatakan pengajuan belum tersedia. Tautan pendaftaran sekolah tidak ikut keluar dari API. Uji lokal mode Production memverifikasi draf, terbit, dan batal terbit; uji browser lokal tanpa JavaScript memverifikasi label, cek jadwal, dan tidak adanya tombol daftar untuk jalur ini.
- Rilis jalur sekolah aktif di Production tanpa Preview: Webpersama `9e801f1` (`dpl_7CSyyueaUe2XvFuksJEpsVPYCEm8`), KATALIS `5592b1f` (`dpl_47iQfDarkTV3ihFThKtNXKN7KfQ5`). Kedua commit ada di `main`. Domain publik lulus cek tanpa login dan JavaScript pada 320/390/1280 CSS px; API menolak akses tanpa token. Saat cek publik, OKTAN ITB 2027 tetap mandiri dan belum ada kartu jalur sekolah. Uji jalur sekolah memakai data fiktif lokal. Untuk membatalkan rilis ini, pakai deployment integrasi awal di atas tanpa mengubah skema atau data.
- Pemeriksaan lanjutan: alur Kalender dan Kimia lulus di Edge publik tanpa login dan JavaScript pada 320/390/1280 CSS px. Ukuran PostgreSQL produksi saat diukur ~15,5 MB, tabel dan indeks katalog ~164 KB. Vercel terkonfirmasi Hobby; CLI tidak menampilkan pemakaian, dan akses API Supabase ditolak. Pemakaian rutin Vercel dan egress Supabase masih perlu angka dashboard. Detail di [catatan pengujian](agent_docs/testing.md#pemeriksaan-lanjutan-production--2-desember-2026).
- Pengguna memutuskan **kata sandi harus sama persis dengan NIS**, termasuk nol di depan. Kata sandi buatan lama tidak berlaku dan sesi dari kebijakan sebelumnya tidak diterima. Tidak ada aktivasi atau penggantian sandi. NIS tidak ditebak dari nama; daftar tetap dibatasi 953 NIS tabel absensi.
- Pemeriksaan PDF lokal menemukan **953 NIS unik** di 25 tabel absensi, tanpa NIS ganda atau kosong. Bagian lampiran tanpa NIS berisi 166 baris nama; 67 tidak cocok persis dengan nama di tabel absensi. Sekolah perlu mengonfirmasi cakupan; jangan menebak atau mengisi NIS dari kecocokan nama. Tidak ada impor massal. Satu NIS asli dipakai untuk uji penyimpanan di PostgreSQL loopback dan baris ujinya dihapus setelah selesai. NIS dan file PDF tidak masuk repo.
- Uji lokal akun memeriksa NIS yang sama langsung masuk; sandi berbeda, NIS tidak terdaftar, akun nonaktif, sandi buatan lama, dan sesi lama ditolak. Lihat [hasil uji akun](agent_docs/testing.md#akun-siswa--uji-lokal).
- Impor daftar pilot sudah dijalankan. Daftar dibatasi pada **953 NIS tabel absensi** menurut persetujuan pengguna; lampiran tanpa NIS tidak dipakai dan tidak ada NIS yang ditebak dari nama. Ekspor memakai `--scope attendance` yang tetap menolak baris rusak, ganda, atau jumlah tidak cocok. Skema privat dan 953 digest sudah masuk PostgreSQL Production lewat URI sesi 5432 dengan CA terverifikasi. Cadangan sebelum perubahan ~457 KB. Tidak ada NIS mentah di repo atau log.
- Akun siswa memakai pool PostgreSQL sendiri agar tidak bergantung pada transaction pooler pool Payload. Variabel Production: `KATALIS_STUDENT_LIVE=1`, `KATALIS_STUDENT_TOKEN` (kedua proyek), `KATALIS_STUDENT_KEY` dan `KATALIS_STUDENT_DATABASE_URI` (sesi 5432) serta `KATALIS_STUDENT_DB_CA` (Webpersama saja). Kunci HMAC hanya ada di Webpersama. Kolom `must_change` dihapus; tabel `approval` juga dihapus.
- Rilis sebelumnya, saat penggantian sandi masih opsional: KATALIS `ec8653d` (`dpl_GqpMWQ2ZSxCKmHy9shvsRWBc2Jfk`) dan Webpersama `b683802` (`dpl_2WZWz34FUeyp9cYGXy2bgTqnTEmJ`). Mengembalikan layanan Webpersama ke versi itu juga mengembalikan kebijakan sandi lama.
- Rilis NIS sebagai satu-satunya sandi: KATALIS `d195187` (`dpl_6efa3Mtyhe75qP2DSjfdCnzXjKvK`) dan Webpersama `f5ae246` (`dpl_GrTd5ALmbRWdYxqCBeGdoSFoTd43`) di `main` dan Production tanpa Preview. Uji akun sintetis di domain publik lulus. Akun uji dan sesinya dihapus; jumlah siswa tetap **953 aktif**. Tidak ada migrasi atau impor ulang untuk perubahan ini.

## Rilis login wajib dan persiapan CRYSTAL — 3 Desember 2026

- KATALIS `b9c2d20` masuk `main` dan Production (`dpl_8eK4QhZyrcdVifxTRoVJRYncjSgw`) tanpa Preview. Beranda, katalog, detail, kalender dan jalur formulir mengarahkan tamu ke login. Cek HTML/RSC anonim di Production dan browser lokal tanpa JavaScript pada 320/390/1280 CSS px lulus. Uji login rilis baru dengan akun nyata dilakukan pemilik akun sendiri.
- Pilot resmi `crystal-oktan-itb-2027`: pengguna menunjuk dirinya sebagai peninjau dan menetapkan tenggat internal 3 Desember 2026, 12.00 WITA. Cek apakah tenggat masih berlaku sebelum membuka intake. Tanggal Januari di luar peta Gasal: **Belum bisa dipastikan**. Tahap tambahan dan izin harus dikonfirmasi.
- Daftar status dan persetujuan sekolah dipisahkan dari intake. Produksi menunggu persetujuan sekolah atas verifikasi offline dan status yang dapat dilihat dengan login NIS. Peninjau tetap memeriksa jadwal terbit terbaru secara offline dan menghubungi siswa secara pribadi. Persetujuan sekolah tidak mendaftarkan tim ke panitia.
- Rilis lanjutan masuk `main` dan Production tanpa Preview: Webpersama `699da51` (`dpl_F4UfZMDccCF5Ub94nnBEWBjCEbfM`) lebih dulu, lalu KATALIS `952c381` (`dpl_9W7iCMLMCPdHyPmz3esu78GNJLs1`). Cek tautan langsung HTML/RSC tanpa akun lulus. Dua API resmi menolak permintaan tanpa izin; panel anonim tidak menampilkan pengajuan. Flag intake dan keputusan belum dipasang. Migrasi kolom keputusan belum diterapkan.
- Cek agregat Production: 953 siswa aktif, 4 akun uji nonaktif, 0 sesi uji belum kedaluwarsa, 0 pengajuan, dan 0 lomba resmi terbit. CRYSTAL belum dibuat di Production. `DATABASE_URI` Production dan Preview tercatat sebagai variabel sensitif yang terpisah; belum terbukti menunjuk basis data berbeda. Dua URL rilis lama yang diperiksa meminta login Vercel, tetapi akses tulis dari seluruh rilis lama belum diverifikasi.
- Sekolah menyetujui nama resmi dari pasangan NIS dan nama di tabel absensi serta status pengajuan yang hanya bisa dilihat lewat akun masing-masing. Pemeriksaan baca-saja mencocokkan seluruh 953 akun aktif dengan daftar lokal. Nama resmi ditampilkan di formulir pengajuan dan dibaca ulang oleh Webpersama saat penyimpanan; import Production belum dilakukan.
- Kalender Genap versi contoh menyalin pola blok lab dan teori Gasal per kelompok mulai awal Genap. Agendanya tidak ikut disalin. Pemeriksaan menggunakan data Gasal menunjukkan contoh tersedia untuk 50 kelompok; seluruh tanggal CRYSTAL Januari tetap **Belum bisa dipastikan**. Alur browser lokal lulus tanpa JavaScript pada 320/390/1280 px.

## Keputusan terbuka dan dampaknya

| Yang belum diputuskan | Tindakan saat dibutuhkan |
|---|---|
| Peta blok genap, petugas penerbit dan cakupan ujian | Minta peta blok genap saat terbit. Konfirmasi versi dan aturan ujian ke sekolah; tanggal yang belum tercakup atau tidak jelas tetap belum pasti. |
| Cakupan daftar NIS, pemulihan akun siswa, data minimum pengajuan, tenggat internal, peninjau dan pemberi izin | Konfirmasi cakupan 953 NIS atau gunakan daftar resmi yang lengkap. Tetapkan prosedur pemulihan identitas sebelum membuka login luas. Putuskan aturan pengajuan sebelum menerima pengajuan nyata. |
| Penerima aspirasi, pengganti, rujukan, penyimpanan, dan penghapusan | Konfirmasi kebijakan sekolah sebelum menerima aspirasi nyata. Gunakan pesan dan akun contoh untuk pengujian. |
| Kuota efektif dan pemilik penagihan jangka panjang | Rilis katalog memakai layanan yang sudah ada. Ukur penggunaan rutin sebelum perluasan; pengajuan dan aspirasi tetap butuh uji terpisah. |
| Perangkat dan peserta pilot | Tentukan sebelum menguji ketiga alur MVP. Versi, port, dan perintah lokal ada di [tech stack](agent_docs/tech_stack.md). |

## Milestone

- [x] Riset parsial, PRD, dan Technical Design tersedia.
- [x] Enam file panduan OpenCode untuk Part 4 disiapkan.
- [x] Katalog dan detail dua lomba fiktif tersedia secara lokal.
- [x] Lingkungan lokal dan PostgreSQL uji terisolasi siap.
- [x] Alur draf, terbit, dan revisi draf teruji dari panel Webpersama hingga katalog siswa. Konfigurasi uji yang salah ditolak sebelum Payload menyiapkan database; R2 nonaktif untuk uji ini.
- [x] Tautan simulasi penyelenggara dan pemberitahuan bahwa formulir jalur sekolah belum tersedia teruji.
- [x] Simulasi lokal pengajuan jalur sekolah dengan akun, lomba, dan jadwal fiktif teruji.
- [ ] Pengajuan jalur sekolah nyata menunggu data minimum, tenggat internal, peninjau, pemberi izin, dan aturan pengecualian dari sekolah.
- [x] Kalender gasal semua kelompok, agenda sekolah, dan cek bentrok dari lampiran tersedia di pratinjau lokal.
- [ ] Kalender kelas dan cek bentrok lintas semester teruji.
- [ ] Aspirasi privat dan batas akses petugas teruji.
- [ ] Uji coba dengan 5 siswa dan pesan fiktif selesai; prasyarat rilis diperiksa.
