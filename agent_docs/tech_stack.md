# Stack dan Lingkungan — KATALIS

**Status 30 November 2026:** katalog fiktif KATALIS sudah memiliki manifest dan lockfile sendiri. Lingkungan lokal memakai Node.js `24.22.3`, npm `11.19.1`, dan Next.js `16.4.6`. Rujukan arsitektur tetap [Technical Design](../docs/TechDesign-KATALIS-MVP.md).

## Stack yang dipilih

| Area | Pilihan dan batasnya |
|---|---|
| Website siswa | Next.js App Router dan TypeScript dalam `webpersama-anak`; manifest memakai Node.js `>=22.23.5` selaras dengan Webpersama. CSS Modules dan token CSS mengacu pada Webpersama tanpa menautkan rilis visual kedua aplikasi. |
| Layanan data dan panel | Browser menuju server KATALIS; server memanggil layanan terbatas Next.js di Webpersama. Payload CMS 3 pada Webpersama mengelola koleksi KATALIS dan akun petugas melalui panel yang sama. |
| Penyimpanan | Satu PostgreSQL produksi Webpersama melalui adapter Payload. README induk mencatat Supabase dan R2; KATALIS tidak membutuhkan database sendiri atau penyimpanan berkas baru. Uji dengan PostgreSQL terisolasi dan data fiktif. |
| Akses | Kalender gasal publik dapat dibuka tanpa akun. Hak petugas dipisah di server. Login siswa untuk pengajuan dan perlindungan antarsitus masih terbuka. ID kelas bukan bukti identitas. |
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

### Deploy Preview

1. Setelah perubahan teruji, periksa bahwa commit tidak memuat data lokal. Push `main`, lalu jalankan `git push origin HEAD:preview` agar kedua branch menunjuk commit yang sama.
2. Buka [Deployments di Vercel](https://vercel.com/trex7/katalis-persama/deployments). Jika push belum membuat deployment, pilih **Create Deployment**, lalu pilih branch `preview` dan cocokkan commit-nya. Deploy otomatis dari `main` dimatikan.
3. Pastikan deployment berstatus **Ready**, targetnya **Preview**, dan commit-nya sama dengan yang dipush. Buka [URL branch Preview](https://katalis-persama-git-preview-trex7.vercel.app/) dengan akun Vercel yang punya akses.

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
- Panel menampilkan koleksi **Lomba KATALIS**. Isi sumber resmi dan, untuk jalur mandiri, tautan pendaftaran resmi. Simpan sebagai draf, periksa tanggal wajib hadir, lalu terbitkan. Daftar menampilkan hingga 100 lomba terbit yang paling baru diperbarui dari kedua jalur; detail lomba terbit lama tetap dapat dibuka lewat URL-nya. Jalur lewat sekolah hanya menampilkan informasi dan cek jadwal. Pengajuan dan aspirasi belum aktif.
- Jika rilis harus dibatalkan, kembalikan deployment KATALIS sebelumnya, lalu Webpersama. Pertahankan tabel baru dan cadangan; jangan hapus data katalog saat mengembalikan kode.

`eslint-config-next` versi ini menarik plugin yang belum mendeklarasikan dukungan ESLint 10. KATALIS memakai ESLint 9 agar kompatibel; npm menandai versi itu sudah di luar masa dukungan.

## Keputusan implementasi yang perlu dijaga

- Aturan cek tanggal ada di Webpersama agar hasil siswa dan petugas konsisten. Gunakan `YYYY-MM-DD` untuk tanggal tanpa jam dan `Asia/Makassar` untuk hari ini serta waktu lokal yang punya jam. Validasi tanggal nyata dan cakupan versi terbit; jangan ubah tanggal kalender menjadi tanggal UTC lalu mengambil harinya.
- Publikasi satu versi kalender per kelas dan semester secara atomik. Tolak periode aktif bertumpang tindih untuk kelas yang sama. Simpan riwayat; cek ulang pengajuan ketika ditinjau dan pastikan versi belum berubah sebelum menyimpan keputusan.
- Kontrak usulan di desain memakai `/api/katalis/v1/`. Batasi operasi dan data yang diteruskan. Pertahankan kompatibilitas ketika aplikasi dirilis bergantian. Webpersama memegang migrasi dan kredensial seperti `DATABASE_URI`, `PAYLOAD_SECRET`, serta R2; server KATALIS hanya memegang alamat layanan dan kredensial khusus jika memang disetujui.
- Pada Payload Local API, teruskan identitas sah dan tetapkan `overrideAccess: false` saat operasi dilakukan atas nama pengguna dan mendukung opsi itu. Uji izin di panel serta REST/GraphQL bawaan. Untuk aspirasi, pisahkan hak kirim dan baca; batasi percobaan kirim tanpa mengandalkan memori satu proses serverless.
- Bedakan input salah, akses ditolak, layanan gagal, dan kalender belum tersedia. Jangan beri status bebas atau bukti penerimaan palsu. Jangan simpan respons sensitif atau hasil cek versi aktif di cache bersama. Log secukupnya tanpa isi aspirasi atau identitas siswa.
