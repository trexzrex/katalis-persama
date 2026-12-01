# Pengujian — KATALIS

Pakai lingkungan terisolasi serta data fiktif untuk lomba contoh, pengajuan, aspirasi, dan akun. Pratinjau kalender memakai lampiran sekolah yang diberikan untuk jadwal kelompok dan agenda. Lihat perintah aplikasi di [tech stack](tech_stack.md).

## Katalog lokal

1. Buka `http://127.0.0.1:3100`, pilih **Lihat Lomba**, lalu pastikan katalog memuat dua lomba berlabel **Contoh**. Buka **Tantangan Inovasi Kimia**, lalu uji **Kembali ke katalog**.
2. Di detail, pastikan **Tenggat pendaftaran** hanya memuat 5 Desember 2026. **Tanggal wajib hadir** memuat penyisihan 10 Desember 2026 dan final 14 Januari 2027.
3. Untuk menguji tanggal kosong, ubah sementara `date` pada tahap `Final` di `lib/competitions.ts` menjadi `null`. Detail harus menampilkan **Belum diumumkan** untuk final dan mempertahankan tanggal lain. Setelah uji, kembalikan `date` ke `'2027-01-14'`.
4. Ulangi navigasi dengan Tab, Shift+Tab, dan Enter. Periksa indikator fokus dan pastikan isi serta tautan tetap dapat digunakan pada 320 CSS px dan pembesaran teks 200%.
5. Pada beranda, periksa **Lihat Lomba** terlihat tanpa gulir pada 320 × 568 dan 568 × 320 CSS px dengan ukuran teks bawaan. Tab ke tautan tersebut, periksa garis fokus hijau di atas latar terang, lalu tekan Enter untuk membuka katalog.

**Hasil 30 November 2026:** `npm ci`, `npm run typecheck`, `npm run lint`, dan `npm run build` lulus. Playwright di Microsoft Edge memverifikasi alur katalog dengan keyboard dan emulasi sentuh, tampilan 320 CSS px dan simulasi teks 200%, reduced motion, kontras teks dan fokus, tanggal final kosong, respons 404, dan navigasi tanpa JavaScript. Axe-core tidak melaporkan pelanggaran pada tiga halaman yang diperiksa. Tes tanggal dengan zona waktu `America/Los_Angeles` tidak menggeser tanggal contoh. Perangkat fisik, pembaca layar, dan pilot siswa belum diuji.

**Uji ulang setelah perbaikan desain:** typecheck, lint, build, dan alur browser lulus pada build baru. Cek visual HP dan desktop, susunan kartu dan linimasa pada 390/740/1280 CSS px, serta tombol Ruby dan kontrasnya. Uji ulang reflow 320 CSS px, simulasi teks 200%, keyboard, sentuh, reduced motion, 404, navigasi tanpa JavaScript, dan axe-core lulus. Kasus final kosong tercakup pada uji tahap awal di atas.

**Uji ulang Poster KATALIS:** typecheck, lint, dan build lulus. Di Edge, tombol **Lihat Lomba** terlihat tanpa gulir pada 320 × 568, 390 × 844, 568 × 320, 740 × 390, dan 1280 × 900 CSS px. Fokus mint, kontras yang diperiksa, navigasi katalog via keyboard dan sentuh, tampilan pada 320 CSS px, simulasi teks 200%, reduced motion, 404, dan navigasi tanpa JavaScript lulus. Axe-core tidak melaporkan pelanggaran pada tiga halaman yang diperiksa. HP fisik dan pembaca layar belum diuji.

**Uji ulang Portal editorial terang:** typecheck, lint, dan build lulus. Di Edge, judul dan tombol beranda rata kiri, tombol **Lihat Lomba** terlihat utuh tanpa gulir, dan ketiga halaman tidak bergulir horizontal pada 320 × 568, 390 × 844, 568 × 320, 740 × 390, dan 1280 × 900 CSS px. Tangkapan layar ketiga halaman ditinjau pada 390 dan 1280 CSS px. Navigasi keyboard dan emulasi sentuh, kontras teks dan fokus, simulasi teks 200%, reduced motion, respons 404, dan navigasi tanpa JavaScript lulus. Axe-core tidak melaporkan pelanggaran pada tiga halaman yang diperiksa. HP fisik dan pembaca layar belum diuji.

## Kalender lokal 2026/2027

1. Dari beranda, buka **Kalender Kelas**. Pemilih memuat 14 kelompok X, 12 XI, 14 XII, dan 10 XIII. Pilih salah satu kelompok **Gasal**, lalu bandingkan jadwal dengan peta blok dan agenda sekolah dengan PDF lokal.
2. Ganti ke **Genap**: agenda PDF masih tampil, dengan pesan bahwa peta blok per kelas belum tersedia.
3. Di **Tantangan Inovasi Kimia**, cek ketidakpastian untuk setiap tanggal wajib hadir. Tenggat tidak ikut dicek.
4. Di **Tantangan Poster Sains**, pilih beberapa kelompok dan cocokkan hasil dengan peta blok lokal. Catatan izin hanya tampil pada hasil tidak bentrok.
5. Jika file data dan tes jadwal lokal tersedia, atur `NODE_ENV=development`, lalu jalankan `node --test tests/school-schedule.test.mjs`. Skenario mencakup rentang inklusif, konflik dan ketidakpastian lintas semester, agenda ujian per kelompok, serta pergantian hari WITA.

Sumber blok: `PETA BLOK SISTEM` edisi Juli 2026, diimpor ke `lib/data/blocks-gasal-2026.json` dengan `python scripts/import-block-schedule.py` (perlu `openpyxl` hanya untuk impor). Agenda di `lib/data/academic-agenda.ts` mengikuti keterangan tanggal pada halaman 1 PDF. Nama pengajar, tanda tangan, dan file sumber mentah tidak ditampilkan. Rilis sekolah masih membutuhkan konfirmasi versi dan aturan izin ujian.

**Hasil 1 Desember 2026:** semua 1.200 pasangan kelompok–minggu cocok dengan workbook. Tujuh tes jadwal lulus dengan zona `America/Los_Angeles`, bersama typecheck, lint, dan build. Edge memverifikasi pemilih 50 kelompok, gasal/genap, alasan setiap tahap, kelompok tidak valid, alur sentuh dan keyboard (termasuk tanpa JavaScript), reflow, dan pembesaran teks 200%. Axe-core tidak menemukan pelanggaran pada tampilan kalender gasal/genap dan hasil cek lomba. HP fisik dan pembaca layar belum diuji.

**Uji ulang setelah tambah contoh poster:** sembilan tes jadwal, typecheck, lint, dan build lulus. Edge pada 320 CSS px tanpa JavaScript memverifikasi dua entri katalog, ketiga status, alasan remedial/genap yang baru, dan tidak ada gulir horizontal pada hasil yang diuji.

**Modern Web Guidance:** `forms` — “always associate `<label>` with its input using `for` and `id`”; `capture-location-agnostic-data` — “identify time zones by IANA name”. Jadwal disimpan sebagai tanggal ISO tanpa jam, sementara hari ini dihitung dengan `Asia/Makassar`.

## Publikasi lomba dari Webpersama

1. Jalankan kedua aplikasi dengan [konfigurasi uji lokal](tech_stack.md#integrasi-katalog-uji-lokal). Masuk sebagai admin uji, lalu buka **KATALIS → Lomba KATALIS** di panel Webpersama.
2. Buat lomba fiktif. Gunakan `https://example.test/info` sebagai sumber dan `https://example.test/daftar` untuk jalur mandiri. Isi presentasi `2026-11-25` dan sisakan tanggal final kosong. Simpan sebagai **Draf**. Lomba tidak boleh terlihat di katalog siswa.
3. Terbitkan dan muat ulang katalog. Buka entri **Uji panel**, lalu cek jadwal menggunakan data lokal. Final tetap **Belum diumumkan** dan hasil final **Belum bisa dipastikan**. Tenggat tidak ikut dicek.
4. Ubah judul dan simpan sebagai draf lagi. Katalog tetap menampilkan judul terakhir yang terbit. Jalur mandiri menampilkan tautan simulasi; jalur sekolah memberi tahu bahwa formulir belum tersedia.
5. Jalankan `node --test tests/catalog-integration.test.mjs` dari `webpersama-anak` dengan `KATALIS_FIXTURE_PASSWORD` berisi sandi khusus admin uji `katalis-fixture@example.test`. Tes membuat akun fiktif jika database uji baru dan menghapus entri lomba yang dibuatnya.
6. Dari `webpersama`, jalankan `node --test tests/katalis-local.test.mjs` untuk memastikan konfigurasi uji yang salah ditolak. Tes ini tidak membuka koneksi database.

## Vercel Preview

`node --test tests/release-schedule.test.mjs` memastikan data kalender lokal tidak dibaca pada build rilis, dan checkout tanpa lampiran tetap berfungsi. Pada Preview, `/lomba` menampilkan dua entri **Contoh**; `/kalender` dan cek bentrok menjelaskan bahwa data jadwal belum tersedia.

## Skenario minimum

| Bagian | Skenario dan hasil yang diharapkan |
|---|---|
| Input admin | Buat draf satu lomba dengan tenggat dan dua tahap hadir. Draf tidak muncul di katalog. Setelah terbit, ringkasan sesuai input. Tanggal palsu ditolak; tanggal kehadiran yang belum lengkap terlihat sebagai belum pasti. |
| Kalender per kelas | Buka kalender kelas langsung, lalu cek dari detail lomba. Kelas berbeda bisa memberi hasil berbeda pada tanggal yang sama. Tanggal awal/akhir dan hari tanpa praktikum di dalam blok tetap bentrok. Hari di luar blok hanya boleh dinyatakan tidak bentrok jika cakupannya sudah divalidasi. |
| Batas semester | Pakai contoh fiktif penyisihan 10 Desember 2026 saat blok gasal dan final 14 Januari 2027 saat kalender genap belum terbit. Keseluruhan **Bentrok**; final **Belum bisa dipastikan**. Terbitkan kalender genap dan cek lagi tanpa mengubah lomba. Verifikasi 29 Februari sah/tidak sah dan penentuan hari di sekitar tengah malam Makassar. |
| Cakupan dan revisi | Jadwal draf tidak berlaku. Kalender atau tanggal kosong tidak dianggap bebas; aturan ujian yang belum jelas tetap belum pasti untuk tanggal terdampak. Terbitkan revisi yang mengubah hasil pengajuan: peninjau melihat **Perlu ditinjau ulang**; tidak ada keputusan otomatis. Versi yang berubah saat peninjauan tidak boleh dipakai untuk menyimpan keputusan lama. |
| Daftar lomba | Tautan eksternal tidak memberi status terdaftar. Pengajuan internal yang valid mendapat konfirmasi setelah disimpan. Pengajuan tertutup ditolak, dan percobaan ulang setelah koneksi putus tidak menggandakan kiriman. Pastikan sistem menghitung ulang dari data server. |
| Aspirasi dan hak akses | Kirim pesan fiktif tanpa nama. Petugas yang ditunjuk bisa membaca; pengunjung, admin lomba, dan petugas jadwal tidak bisa membaca dari panel maupun REST/GraphQL. Kegagalan simpan tidak memberi bukti penerimaan. Ulangi kiriman dengan kunci sama; verifikasi tidak ada duplikasi dan isi tidak masuk log/cache. |
| Layanan dan UI | Simulasikan layanan data lokal tidak tersedia. UI menawarkan cara mencoba lagi tanpa hasil “tidak bentrok”. Periksa HP dan desktop, 320 CSS px, zoom teks, keyboard dan fokus, label, kontras, reduced motion, dan pesan status yang terbaca tanpa warna. |
| Regresi Webpersama | Jika mengubah induk, cek masuk panel, publikasi konten biasa, dan halaman publik yang terkait. Uji migrasi dan pemulihan hanya terhadap lingkungan yang disetujui, dengan prioritas lingkungan uji. |

## Cara memilih pemeriksaan

- Perubahan aturan tanggal: tes unit untuk rentang, tahun kabisat, cakupan, status gabungan dan batas semester.
- Perubahan API atau data: tes integrasi atas hasil, revisi, penolakan akses, kegagalan dan kirim ulang; pakai peran contoh berbeda dan cek data yang benar-benar dikembalikan.
- Perubahan UI: uji dalam browser pada alur siswa atau petugas yang terkena. Laporkan pemeriksaan yang dijalankan; jangan mengklaim WCAG 2.1 AA tercapai tanpa pengujian yang sesuai.
- Perubahan runtime: jalankan pemeriksaan tipe, lint, build, dan tes terkait dari root yang benar jika tersedia. Jangan lemahkan cek untuk membuat hasil lulus.
- Pilot: catat apakah minimal **4 dari 5 siswa** menyelesaikan alur lomba tanpa bantuan, lalu verifikasi semua aspirasi uji sampai ke petugas dan tidak terbaca pengurus lomba. Target ini belum diuji.
