# Stack dan Lingkungan — KATALIS

**Status 30 November 2026:** katalog fiktif KATALIS sudah memiliki manifest dan lockfile sendiri. Lingkungan lokal memakai Node.js `24.22.3`, npm `11.19.1`, dan Next.js `16.4.6`. Rujukan arsitektur tetap [Technical Design](../docs/TechDesign-KATALIS-MVP.md).

## Stack yang dipilih

| Area | Pilihan dan batasnya |
|---|---|
| Website siswa | Next.js App Router dan TypeScript dalam `webpersama-anak`; manifest memakai Node.js `>=22.23.5` selaras dengan Webpersama. CSS Modules dan token CSS mengacu pada Webpersama tanpa menautkan rilis visual kedua aplikasi. |
| Layanan data dan panel | Browser menuju server KATALIS; server memanggil layanan terbatas Next.js di Webpersama. Payload CMS 3 pada Webpersama mengelola koleksi KATALIS dan akun petugas melalui panel yang sama. |
| Penyimpanan | Satu PostgreSQL produksi Webpersama melalui adapter Payload. README induk mencatat Supabase dan R2; KATALIS tidak membutuhkan database sendiri atau penyimpanan berkas baru. Uji dengan PostgreSQL terisolasi dan data fiktif. |
| Akses | Kalender Gasal publik dapat dibuka tanpa akun. Akun siswa memakai NIS terdaftar yang sama persis di kedua kolom login. Pengajuan belum dibuka. ID kelas bukan bukti identitas. |
| Rilis | Kode dipush ke [trexzrex/katalis-persama](https://github.com/trexzrex/katalis-persama). [Situs publik](https://katalis-persama.vercel.app/) memakai Vercel Production. Rilis yang terhubung ke Webpersama, alamat sekolah, dan migrasi masih terpisah. |
| Alat pengembangan | OpenCode membaca `AGENTS.md` dari folder proyek. Buka `webpersama-anak` sebagai workspace. Tidak perlu adapter tambahan. Model atau akun khusus tidak ditetapkan untuk proyek ini; AI tidak dipanggil oleh produk. |

## Perintah yang tercatat

Jalankan perintah di root repo yang sesuai. `webpersama` dan `webpersama-anak` adalah folder saudara. Periksa konfigurasi lokal sebelum build, dev server, atau migrasi yang dapat menyentuh database.

| Tujuan | `../webpersama` | `webpersama-anak` |
|---|---|---|
| Pasang berdasarkan lockfile | `npm ci` | `npm ci` |
| Dev | `npm run dev` (script repo memakai `next dev --webpack`) | `npm run dev`, buka `http://127.0.0.1:3100` |
| Tipe | `npx tsc --noEmit` setelah dependensi terpasang | `npm run typecheck` |
| Lint dan build | `npm run lint`, `npm run build` | `npm run lint`, `npm run build`; pratinjau hasil build lokal dengan `npm start`. |
| Tes | Tidak ada script `test` di manifest yang diperiksa | Skenario katalog di [testing](testing.md); belum ada skrip `npm test`. |
| Payload | `npm run generate:types`, `npm run generate:importmap` bila perlu; README mencatat `npx payload migrate:create` dan `npx payload migrate` | Tidak menjalankan migrasi. |
| Browser | Jalankan lokal jika tersedia; periksa `/admin` dan alur publik yang terdampak | Jalankan skenario katalog pada [testing](testing.md). |

### Deploy Production

Setelah uji lokal lulus dan data yang dipakai sudah disetujui, periksa bahwa commit tidak memuat data privat. Deploy otomatis dari `main` KATALIS dimatikan. Push `main`, buat arsip dari commit teruji, jalankan `vercel deploy --prod --skip-domain`, lalu promosikan deployment yang **Ready**. Cek domain publik tanpa login. Arahan rilis saat ini tidak memakai Preview.

Di PowerShell, gunakan `npm.cmd` jika `npm` diblokir kebijakan eksekusi skrip. Katalog lokal membaca `lib/competitions.ts`; tidak membutuhkan `.env`, Webpersama, atau PostgreSQL. Ikuti `AGENTS.md` Webpersama saat menyentuh repo induk, termasuk membaca panduan Next.js yang terpasang sebelum menulis kode Next.js di sana.

### Kalender uji lokal

`npm run dev` lokal membaca `lib/data/blocks-gasal-2026.json` dan `lib/data/academic-agenda-2026.json`. Kedua file tetap di luar Git dan sumber deploy Vercel. Jika data belum tersedia, kalender dan cek bentrok menampilkan penjelasan.

Peta blok dibuat dengan skrip impor lokal `python scripts/import-block-schedule.py` menggunakan lampiran Excel. Dari transkripsi lokal `lib/data/academic-agenda.ts`, buat JSON agenda dengan Node.js:

```sh
node --input-type=module -e "import { writeFileSync } from 'node:fs'; import { agendaData } from './lib/data/academic-agenda.ts'; writeFileSync('./lib/data/academic-agenda-2026.json', JSON.stringify(agendaData, null, 2))"
```

Mulai ulang server lokal setelah mengganti file JSON.

### Kalender gasal publik

Setelah memeriksa sumber yang diizinkan, jalankan `node scripts/pack-published-schedule.mjs`. Skrip menghasilkan paket berisi blok kelas dan agenda gasal yang dipakai situs. Untuk Vercel, kirim langsung ke pengaturan server **Production**:

```powershell
node scripts/pack-published-schedule.mjs | vercel.cmd env add KATALIS_PUBLISHED_SCHEDULE production --project katalis-persama --scope trex7 --sensitive --yes
```

Jika variabel sudah ada, gunakan `--force` hanya saat memperbarui paket yang diizinkan. Deploy ulang Production dari commit `main` yang teruji, lalu promosikan build yang **Ready** agar domain publik memakai data baru. Periksa [kalender publik](https://katalis-persama.vercel.app/kalender) dan hasil cek di detail lomba. Preview tidak perlu variabel ini.

### Integrasi katalog uji lokal

1. Siapkan klaster PostgreSQL khusus uji yang mendengarkan **hanya** pada `127.0.0.1:55431`, dengan database kosong `katalis_catalog_test` dan akun uji `katalis_fixture`. Jangan gunakan database sekolah atau memakai ulang database kerja lain. Contoh lokal menggunakan PostgreSQL 18 dengan autentikasi `trust` pada klaster khusus loopback ini saja.
2. Dari `webpersama`, jalankan perintah berikut dalam PowerShell tersendiri. Payload menyiapkan skema development pada database uji; penyimpanan R2 tidak diaktifkan dalam mode ini.

   ```powershell
   $env:DATABASE_URI = 'postgresql://katalis_fixture@127.0.0.1:55431/katalis_catalog_test?sslmode=disable'
   $env:PAYLOAD_SECRET = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
   $env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:3101'
   $env:KATALIS_LOCAL_CATALOG = '1'
   npm.cmd run dev -- --hostname 127.0.0.1 --port 3101
   ```

3. Dari `webpersama-anak`, jalankan `$env:KATALIS_LOCAL_CATALOG = '1'` lalu `npm.cmd run dev`. Kunjungi [panel uji](http://127.0.0.1:3101/admin/collections/katalis-lomba) dan [katalog](http://127.0.0.1:3100/lomba). Untuk kembali ke katalog contoh mandiri, hentikan KATALIS, hapus variabel dengan `Remove-Item Env:KATALIS_LOCAL_CATALOG`, lalu jalankan lagi.

Mode uji hanya bekerja di development. Jika `KATALIS_LOCAL_CATALOG=1` tetapi mode atau alamat database Webpersama tidak cocok, Payload menolak inisialisasi. Build lokal biasa hanya memakai lomba contoh.

### Integrasi katalog Production

- Rilis integrasi ini mengikuti arahan pengguna: uji lokal, lalu Production tanpa Preview. Terapkan migrasi tambahan di Webpersama dari commit yang teruji. Validasi cadangan, skema uji, login panel, dan API sebelum mempromosikan kedua rilis.
- `KATALIS_CATALOG_TOKEN` adalah rahasia server yang sama, khusus Production pada kedua proyek Vercel. KATALIS memanggil `https://persama.my.id` melalui server dan tidak menerima kredensial database. `KATALIS_PUBLISHER_ID` hanya di Webpersama; nilainya ID akun Payload pengelola katalog.
- Panel menampilkan koleksi **Lomba KATALIS**. Isi sumber resmi dan, untuk jalur mandiri, tautan pendaftaran resmi. Simpan sebagai draf, periksa tanggal wajib hadir, lalu terbitkan. Daftar menampilkan hingga 100 lomba terbit yang paling baru diperbarui dari kedua jalur; detail lomba terbit lama tetap dapat dibuka lewat URL-nya. Jalur lewat sekolah menampilkan informasi dan cek jadwal. Tombol pengajuan hanya tersedia jika sekolah sudah membukanya untuk lomba itu.
- Jika rilis harus dibatalkan, kembalikan deployment KATALIS sebelumnya, lalu Webpersama. Pertahankan tabel baru dan cadangan; jangan hapus data katalog saat mengembalikan kode.

`eslint-config-next` versi ini menarik plugin yang belum mendeklarasikan dukungan ESLint 10. KATALIS memakai ESLint 9 agar kompatibel; npm menandai versi itu sudah di luar masa dukungan.

### Akun siswa sebelum pilot

- `KATALIS_STUDENT_LIVE=1` mengaktifkan fitur pada kedua deployment Production. Server berbagi `KATALIS_STUDENT_TOKEN` khusus akun. Hanya Webpersama memegang `KATALIS_STUDENT_KEY` untuk HMAC, `KATALIS_STUDENT_DATABASE_URI`, dan `KATALIS_STUDENT_DB_CA`. Akun siswa memakai pool PostgreSQL sendiri dengan URI sesi port 5432 dan `rejectUnauthorized: true`, bukan pool Payload, karena pool bersama dapat memakai transaction pooler yang tidak aman untuk `BEGIN` dan kunci baris. CA yang sama diverifikasi pada koneksi Production sebelum migrasi. Tidak ada kunci petugas atau daftar ID petugas.
- Server hanya membuat sesi jika kata sandi sama persis dengan NIS yang terdaftar dan aktif. Hash sandi buatan sebelumnya tidak dipakai; skema dipertahankan agar rilis tidak perlu migrasi. Sesi lama tidak diterima. Tidak ada rute ganti sandi.
- Pengelola data sekolah mengesahkan cakupan daftar. Validasi sumber secara lokal dengan `scripts/katalis-student-roster.py` di Webpersama. Pertahankan nol di depan; jangan mengisi NIS dari kecocokan nama. Terapkan hanya migrasi tambahan `scripts/katalis-student.sql` atau delta `scripts/katalis-student-direct.sql` dengan koneksi TLS terverifikasi dan cadangan teruji. File sumber dan hasil ekspor tetap di luar Git, log, dan unggahan deploy.
- Jika siswa tidak ingat NIS, arahkan ke pengelola data sekolah. Karena NIS dipakai sebagai sandi, siapa pun yang mengetahuinya dapat masuk; jangan mengandalkan login ini untuk membuka data sensitif.
- Tidak ada pergantian petugas aktivasi karena peran itu dihapus. Untuk menghentikan login, nonaktifkan fitur di kedua deployment atau set `enabled = false` pada baris siswa; pertahankan skema dan data sampai keputusan pemulihan diambil.

### Pengajuan jalur sekolah — simulasi lokal

- Jalankan kedua aplikasi di development dengan `KATALIS_LOCAL_APPLICATION=1`, `KATALIS_LOCAL_STUDENT=1`, dan `KATALIS_STUDENT_TOKEN` uji yang sama. Jangan aktifkan `KATALIS_LOCAL_CATALOG` atau `KATALIS_STUDENT_LIVE` pada sesi ini.
- Di Webpersama, pakai database `postgresql://katalis_fixture@127.0.0.1:55431/katalis_application_test?sslmode=disable`. Buat `KATALIS_STUDENT_KEY` dan `PAYLOAD_SECRET` khusus uji, set `NODE_ENV=development` dan jalankan `node --conditions=development scripts/seed-katalis-application.mjs`. Skrip mengisi database dengan satu lomba fiktif, empat akun siswa (`00017001`–`00017004`), serta akun peninjau dan admin uji; lihat `docs/KATALIS-PENGAJUAN-UJI.md` di checkout Webpersama. Jalankan Webpersama dengan `node node_modules/next/dist/bin/next dev --turbopack --hostname 127.0.0.1 --port 3117`.
- Di KATALIS, jalankan `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3116`. Buka [detail lomba uji](http://127.0.0.1:3116/lomba/uji-pengajuan-sekolah), pilih **Ajukan lewat sekolah**, masuk dengan akun fiktif, lalu pilih kelompok. Peninjau yang ditunjuk dapat membaca hasil per tahap di [panel uji](http://127.0.0.1:3117/admin/pengajuan-uji).
- Untuk perangkat lain di LAN, set `KATALIS_LOCAL_LAN=1` di kedua proses (dan di `.env.local` bila dipakai), lalu ganti `--hostname 127.0.0.1` menjadi `--hostname 0.0.0.0`. Buka `http://<IP-LAN>:3116` dan `http://<IP-LAN>:3117/admin/pengajuan-uji`; IP dapat dilihat dengan `ipconfig`. Origin LAN hanya diterima untuk IPv4 privat pada port `3116`, dan hanya bila flag itu aktif. Jangan gunakan pada Wi-Fi publik atau jaringan yang tidak dipercaya; akun peninjau uji memakai kata sandi contoh. Windows Firewall harus mengizinkan Node.js masuk pada jaringan tersebut.
- Simulasi menyimpan satu pengajuan per akun uji untuk lomba itu. Kirim ulang menampilkan pengajuan pertama. Data kelas dipilih sendiri, jadwal fiktif, dan panel hanya baca. Tidak ada konfigurasi Production untuk mengaktifkan simulasi.

### Pengajuan di Production

- Login siswa aktif di `/akun`. Periksa perubahan Production dengan akun nyata yang berwenang; NIS dan kata sandi tidak dicatat di repo atau log.
- Pengajuan resmi memakai `/akun/daftar/[slug]` dan `POST /api/katalis/v1/pendaftaran` (server KATALIS ke Webpersama dengan token akun). Pengelola katalog menerbitkan lomba jalur sekolah, menetapkan tenggat internal WITA, dan menunjuk akun peninjau sebelum membuka pengajuan. Nama dan kelompok kelas dikirim lewat POST. Bukti penerimaan adalah kiriman pertama yang tersimpan per akun dan lomba; sekolah tetap menangani izin di luar KATALIS.
- KATALIS memakai pemeriksa bentrok yang sama dengan detail lomba dan paket jadwal Gasal terbit. Webpersama memeriksa kembali bahwa lomba masih terbuka serta tahap yang diperiksa cocok dengan data terbit sebelum menyimpan hasil dan revisi jadwal. Jadwal yang belum tercakup tetap berstatus **Belum bisa dipastikan**.
- `/akun/pengajuan` dan API simulasi lama tetap `404` di Production. Sakelar lama `KATALIS_APPLICATION_TEST` tidak berpengaruh. Empat akun fiktif yang dinonaktifkan dan dua entri uji (`uji-pengajuan-sekolah`, `oktan-itb-2027`) tidak dipakai untuk pengajuan resmi.

## Keputusan implementasi yang perlu dijaga

- Pengajuan versi awal memakai pemeriksa tanggal KATALIS di server; petugas membaca hasil yang tersimpan di Webpersama. Gunakan `YYYY-MM-DD` untuk tanggal tanpa jam dan `Asia/Makassar` untuk hari ini serta waktu lokal yang punya jam. Validasi tanggal nyata dan cakupan versi terbit; jangan ubah tanggal kalender menjadi tanggal UTC lalu mengambil harinya.
- Publikasi satu versi kalender per kelas dan semester secara atomik. Tolak periode aktif bertumpang tindih untuk kelas yang sama. Simpan riwayat; cek ulang pengajuan ketika ditinjau dan pastikan versi belum berubah sebelum menyimpan keputusan.
- Kontrak usulan di desain memakai `/api/katalis/v1/`. Batasi operasi dan data yang diteruskan. Pertahankan kompatibilitas ketika aplikasi dirilis bergantian. Webpersama memegang migrasi dan kredensial seperti `DATABASE_URI`, `PAYLOAD_SECRET`, serta R2; server KATALIS hanya memegang alamat layanan dan kredensial khusus jika memang disetujui.
- Pada Payload Local API, teruskan identitas sah dan tetapkan `overrideAccess: false` saat operasi dilakukan atas nama pengguna dan mendukung opsi itu. Uji izin di panel serta REST/GraphQL bawaan. Untuk aspirasi, pisahkan hak kirim dan baca; batasi percobaan kirim tanpa mengandalkan memori satu proses serverless.
- Bedakan input salah, akses ditolak, layanan gagal, dan kalender belum tersedia. Jangan beri status bebas atau bukti penerimaan palsu. Jangan simpan respons sensitif atau hasil cek versi aktif di cache bersama. Log secukupnya tanpa isi aspirasi atau identitas siswa.
