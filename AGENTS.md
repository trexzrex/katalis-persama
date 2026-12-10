# AGENTS.md — KATALIS

KATALIS membantu siswa SMK SMAK Makassar menemukan lomba, mengecek bentrok kalender kelas, dan mengirim aspirasi privat. Persama mengelola website siswa; petugas berwenang memakai panel Webpersama.

## Baca saat relevan

- Ruang lingkup dan kriteria penerimaan: [PRD](docs/PRD-KATALIS-MVP.md).
- Arsitektur dan integrasi: [Technical Design](docs/TechDesign-KATALIS-MVP.md).
- Lanjut sesi: baca [MEMORY.md](MEMORY.md), lalu perbarui setelah ada keputusan, kemajuan, atau temuan penting.
- Ringkasan produk: [project brief](agent_docs/project_brief.md). Lingkungan dan perintah: [tech stack](agent_docs/tech_stack.md). Skenario uji: [testing](agent_docs/testing.md) dan [review checklist](REVIEW-CHECKLIST.md).

## Aturan proyek

- KATALIS dirilis terpisah. Server KATALIS memakai layanan terbatas di Webpersama; panel Payload dan satu PostgreSQL produksi tetap milik Webpersama. Saat bekerja di repo saudara `../webpersama`, baca `AGENTS.md` di sana dan pertahankan alur situs yang sudah ada.
- Admin memasukkan lomba satu per satu. Cek tanggal wajib hadir, bukan tenggat. Untuk setiap tanggal kalender Makassar, pakai versi jadwal kelas yang sudah disahkan dan terbit untuk tanggal itu, bahkan jika lomba melintasi semester.
- Seluruh blok lab termasuk hari pertama, hari terakhir, dan hari tanpa praktikum dihitung bentrok. Data kurang atau aturan ujian belum jelas pada tanggal terkait berarti **Belum bisa dipastikan**. **Tidak bentrok menurut jadwal** bukan izin. Jika hasil pengajuan berubah, tandai untuk ditinjau petugas.
- Nama pada aspirasi opsional; jangan menjanjikan anonim penuh. Hanya petugas sekolah yang ditunjuk boleh membaca isi. Terapkan izin di server termasuk API bawaan, bukan hanya penyembunyian menu. Jangan masukkan isi atau identitas ke log, cache bersama, atau analitik.
- Target Rp0 biaya tambahan, tanpa tenggat tetap. Tidak ada AI di aplikasi. Di OpenCode, jelaskan kode dengan bahasa sederhana: apa yang berubah, kenapa, dan cara mengujinya.

## Cara kerja dan batas akses

- Pada build pertama, usulkan potongan fitur dan cara mengeceknya. Mulai setelah pengguna menyetujui rencana atau memberi izin implementasi. Lanjutkan pekerjaan lokal, pemeriksaan, dan perbaikan dalam lingkup yang disetujui tanpa meminta izin tiap edit.
- Pakai lingkungan uji terisolasi dan data fiktif untuk lomba contoh, pengajuan, aspirasi, dan akun uji. Atas arahan pengguna, pratinjau kalender lokal memakai lampiran sekolah untuk jadwal kelompok dan agenda, tanpa data pribadi. Pastikan target koneksi sebelum menjalankan server, build yang membaca data, atau migrasi. Jangan berikan kredensial database, Payload, atau R2 Webpersama ke KATALIS. Jauhkan rahasia dan data siswa dari commit dan prompt AI.
- Perubahan kode lokal berbeda dari tindakan live. Pastikan izin mencakup tindakan dan target sebelum mengirim keluar, deploy, menimbulkan biaya, mengubah akses, melakukan migrasi produksi, atau menghapus data. Pertahankan perubahan pengguna yang tidak terkait.
- Setelah perubahan kode KATALIS selesai dan teruji, commit, push ke `main` di `https://github.com/trexzrex/katalis-persama.git`, lalu deploy dan verifikasi Vercel Production sesuai [alur rilis](agent_docs/tech_stack.md#deploy-production). Repo bersifat publik; jaga lampiran sekolah, hasil ekstraksi jadwal, dan data uji privat tetap lokal. Rilis kode ini tidak mencakup perubahan data atau layanan Webpersama.
- Verifikasi perilaku yang terdampak. Laporkan apa yang berubah, pemeriksaan yang benar-benar dijalankan, yang belum diperiksa, keputusan terbuka, dan langkah pemulihan jika relevan.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
