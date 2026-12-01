# Memory — KATALIS

## Status saat ini

- Tahap: katalog dan kalender kelas lokal. Pengguna menyetujui tampilan katalog. Detail lomba contoh bisa mengecek tanggal wajib hadir terhadap jadwal sekolah dari lampiran.
- Jalankan `npm run dev` di `webpersama-anak`, lalu buka `http://127.0.0.1:3100`. Data contoh ada di `lib/competitions.ts`. Mode uji lokal juga membaca lomba terbit dari panel Webpersama (`3101`) dengan PostgreSQL uji loopback (`55431`); lihat [cara menjalankan](agent_docs/tech_stack.md#integrasi-katalog-uji-lokal).
- Pengguna meminta jadwal asli untuk semua tingkat. Di lingkungan lokal, `/kalender` menampilkan peta blok gasal dan agenda tahunan dari lampiran. Pengguna mengonfirmasi sekolah belum menerbitkan peta blok per kelas genap.
- [KATALIS publik](https://katalis-persama.vercel.app/) memakai Production dan bisa dibuka tanpa login. Pengguna mengizinkan blok per kelas dan agenda gasal dipakai untuk kalender dan cek bentrok publik. [Paket gasal](agent_docs/tech_stack.md#kalender-gasal-publik) disimpan di pengaturan server Production; lampiran dan ekstraksi lokal tetap di luar Git. Belum ada peta blok genap.

## Keputusan yang perlu dibawa ke sesi berikutnya

- 30 November 2026 — KATALIS website siswa terpisah dengan Next.js dan TypeScript. Server Webpersama memegang aturan, panel Payload, dan PostgreSQL. Visual mengacu Webpersama, bersih dan minimalis, mengutamakan HP.
- 30 November 2026 — Admin mengisi lomba satu per satu. Petugas menerbitkan kalender semester di panel yang sama. Periksa tiap tanggal ke versi yang berlaku untuk kelas dan tanggal tersebut. Kalender belum terbit berarti belum pasti; seluruh blok lab bentrok.
- 30 November 2026 — OpenCode dipakai untuk menulis kode dan menjelaskan cara kerja serta cara uji. Tidak ada AI di produk. Target Rp0 biaya tambahan; waktu fleksibel.
- 30 November 2026 — Contoh katalog: tenggat 5 Desember 2026, penyisihan 10 Desember 2026, final 14 Januari 2027. Tanggal wajib hadir yang kosong tampil **Belum diumumkan**. Status ini berbeda dari hasil cek bentrok **Belum bisa dipastikan** yang direncanakan untuk MVP.
- 1 Desember 2026 — Tambah **Tantangan Poster Sains** untuk menguji hasil cek tiga kelompok pada tanggal lomba yang sama. Alasan **Belum bisa dipastikan** menjelaskan kekurangan data jadwal. Catatan tentang izin tampil hanya pada hasil **Tidak bentrok menurut jadwal**.
- 1 Desember 2026 — Setelah kode KATALIS selesai dan teruji, push ke `trexzrex/katalis-persama` dan verifikasi Vercel Preview. Dokumen sekolah dan hasil ekstraksinya tetap lokal sampai izin publikasi dikonfirmasi.
- 30 November 2026 — Pengguna memilih **Portal editorial terang** untuk menggantikan Poster KATALIS dan kartu lama. Beranda memakai judul serif rata kiri dan tombol hijau Webpersama; katalog memakai baris bergaris tipis berlabel **Contoh**; detail memisahkan tenggat dari daftar tanggal wajib hadir. Referensi: [Hero Minimalism](https://21st.dev/@lyanchouss/components/hero-minimalism) dan [Changelog List](https://21st.dev/@shadcnstore/components/changelog-4). CSS lokal, tanpa dependensi baru.

## Audit situs publik — 1 Desember 2026

- Tiga subagent mengaudit fungsi, merancang UI, dan mengevaluasi alur siswa secara terpisah. Temuan diteruskan ke perancang, lalu rancangan V2 ditinjau ulang dan disetujui pengguna.
- V2 membedakan pilihan formulir yang belum dikirim dari hasil cek terakhir. Edge dapat memulihkan pilihan belum dikirim ketika kembali ke halaman yang disimpan, bahkan dengan `autocomplete="off"`; hasil dan navigasi kalender tetap memakai pilihan yang dikirim.
- Rancangan mempertahankan Portal Editorial Terang dan GET native. Hasil valid menampilkan kelompok dan alasan per tanggal; tautan tidak valid membuka pesan yang dapat difokuskan sebelum pemilih. Tautan kalender menyebut semester tujuan dan hasil cek menyebut edisi sumber untuk tanggal yang memakainya.
- Kalender bulanan memakai navigasi dan tautan tanggal tanpa bergantung pada JavaScript. Penanda beda sumber diturunkan dari irisan tanggal; tampilan tanpa kelompok hanya menandai irisan yang berlaku bagi semua kelompok. Paket publik tetap Gasal saja.

## Keputusan terbuka dan dampaknya

| Yang belum diputuskan | Tindakan saat dibutuhkan |
|---|---|
| Peta blok genap, petugas penerbit dan cakupan ujian | Minta peta blok genap saat terbit. Konfirmasi versi dan aturan ujian ke sekolah; tanggal yang belum tercakup atau tidak jelas tetap belum pasti. |
| Login siswa, data minimum, tenggat internal, peninjau dan pemberi izin, pengecualian | Konfirmasi ke sekolah sebelum menerima pengajuan nyata. Jangan menggunakan ID kelas sebagai bukti identitas. |
| Penerima aspirasi, pengganti, rujukan, penyimpanan, dan penghapusan | Konfirmasi kebijakan sekolah sebelum menerima aspirasi nyata. Gunakan pesan dan akun contoh untuk pengujian. |
| Pemilik repo, migrasi, rilis dan tagihan; host, alamat, kuota, akses antarsitus dan lingkungan uji | Tinjau dengan pengelola Webpersama. Belum menghalangi perencanaan lokal; jangan sambungkan pilot ke produksi atau berasumsi paket gratis memenuhi kebutuhan. |
| Perangkat dan peserta pilot | Tentukan sebelum menguji ketiga alur MVP. Versi, port, dan perintah lokal ada di [tech stack](agent_docs/tech_stack.md). |

## Milestone

- [x] Riset parsial, PRD, dan Technical Design tersedia.
- [x] Enam file panduan OpenCode untuk Part 4 disiapkan.
- [x] Katalog dan detail dua lomba fiktif tersedia secara lokal.
- [x] Lingkungan lokal dan PostgreSQL uji terisolasi siap.
- [x] Alur draf, terbit, dan revisi draf teruji dari panel Webpersama hingga katalog siswa. Konfigurasi uji yang salah ditolak sebelum Payload menyiapkan database; R2 nonaktif untuk uji ini.
- [x] Tautan simulasi penyelenggara dan pemberitahuan bahwa formulir jalur sekolah belum tersedia teruji.
- [ ] Pengajuan jalur sekolah menunggu keputusan kebijakan.
- [x] Kalender gasal semua kelompok, agenda sekolah, dan cek bentrok dari lampiran tersedia di pratinjau lokal.
- [ ] Kalender kelas dan cek bentrok lintas semester teruji.
- [ ] Aspirasi privat dan batas akses petugas teruji.
- [ ] Uji coba dengan 5 siswa dan pesan fiktif selesai; prasyarat rilis diperiksa.
