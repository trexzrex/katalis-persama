# Review Checklist — KATALIS

Pilih pemeriksaan sesuai perubahan. Tandai lulus setelah ada bukti. Jika pemeriksaan tidak relevan atau lingkungan belum tersedia, catat alasannya.

## Lingkup dan lingkungan

- [ ] Perubahan sesuai PRD dan rencana yang diizinkan; perubahan pengguna yang tidak terkait tetap utuh.
- [ ] Data fiktif dan konfigurasi uji terisolasi. Periksa target sebelum menjalankan operasi yang bisa membaca atau menulis database.
- [ ] Tidak ada rahasia, data siswa, atau isi aspirasi di diff, log, dan tangkapan layar. Tindakan eksternal atau live yang dilakukan memiliki izin yang mencakup targetnya.
- [ ] Sebelum push atau deploy Preview, pastikan commit tidak memuat lampiran sekolah atau hasil ekstraksi jadwal.
- [ ] Tes relevan, typecheck, lint, dan build diperiksa sesuai dampak. Untuk perubahan dependensi, periksa temuan audit yang relevan dan catat yang belum ditangani.

## Perilaku dan keamanan

- [ ] **Lomba:** draf tidak terlihat; tenggat dan tanggal wajib hadir terpisah; draf bisa ditinjau sebelum terbit; tautan resmi dan pengajuan sekolah memberi status berbeda; pengajuan tutup ditolak.
- [ ] **Kalender:** hari awal/akhir lab, hari tanpa praktikum, beda kelas, pergantian semester, kalender belum terbit, dan jadwal direvisi menghasilkan status yang benar. Hasil tidak bentrok tetap berlabel bukan izin sekolah.
- [ ] **Aspirasi:** pesan fiktif tanpa nama diterima oleh petugas yang ditunjuk. Pengunjung dan petugas tanpa hak baca tidak menerima isi melalui panel maupun REST/GraphQL. Pengiriman gagal tidak memberi konfirmasi palsu.
- [ ] Input divalidasi di server; kirim ulang tidak menambah rekaman untuk operasi yang sama. Cek pembatasan kirim serta jalur alternatif yang dapat melewati aturan endpoint.
- [ ] Jika menyentuh Webpersama, periksa alur admin lama dan konten publik yang terdampak. Jika UI berubah, periksa HP, reflow 320 CSS px, pembesaran teks, keyboard, fokus, kontras, reduced motion, dan pesan yang dapat dimengerti tanpa warna.
- [ ] Sebelum pilot online/rilis: konfirmasi pemilik akses dan migrasi, kesiapan jadwal serta petugas, kebijakan sekolah, pemulihan rilis, paket, dan target Rp0. Sebelum data nyata masuk, pastikan keputusan yang relevan sudah disetujui sekolah.

## Bukti yang dilaporkan

- File dan perilaku yang berubah.
- Perintah serta skenario manual yang benar-benar dijalankan, hasilnya, dan lingkungan yang dipakai.
- Pemeriksaan yang belum dilakukan dan alasannya, keputusan yang masih diperlukan, serta langkah pemulihan jika relevan.
