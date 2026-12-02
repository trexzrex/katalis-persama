# Technical Design Document: KATALIS MVP

## How We'll Build It

**KATALIS — Kanal Terpadu Akses Lomba dan Aspirasi Siswa** adalah website siswa SMK SMAK Makassar untuk menemukan lomba, mengecek kalender blok per kelas, dan mengirim aspirasi privat. Persama mengelola situs; petugas sekolah menangani peninjauan pengajuan, penerbitan kalender, dan aspirasi sesuai wewenangnya. Dasar desain: [PRD KATALIS](PRD-KATALIS-MVP.md) dan [riset KATALIS](research-KATALIS.md) berstatus **Partial research**.

**Keputusan: opsi B, website terpisah.** Buat aplikasi Next.js App Router dan TypeScript untuk siswa, dengan rilisnya sendiri. Browser memakai server KATALIS untuk mengirim permintaan; server KATALIS memanggil layanan data yang dibuat khusus di server Webpersama. Webpersama menjalankan aturan dan menyimpan data dengan Payload CMS dan PostgreSQL yang sudah ada. Semua pekerjaan petugas berlangsung di `/admin` Webpersama. KATALIS tidak memerlukan koneksi database sendiri atau panel baru.

| Keputusan | Pilihan yang dibandingkan | Alasan dan konsekuensi |
|---|---|---|
| Website siswa | **Next.js terpisah (dipilih):** alat serupa dengan Webpersama, rilis mandiri, perlu mengelola dua aplikasi. **Halaman `/katalis` di Webpersama:** integrasi dan rilis lebih sederhana, tetapi berbagi jadwal rilis dengan situs induk. | Pilih rilis mandiri sesuai kebutuhan yang disepakati. Jika server Webpersama sedang gagal, fitur yang perlu datanya tetap bisa terganggu. |
| Akses data | **Layanan terbatas di Webpersama (dipilih):** satu tempat mengatur izin dan hasil cek, perlu mengembangkan kontrak antarsitus. **Akses PostgreSQL langsung dari server KATALIS:** lebih sedikit lompatan jaringan, tetapi butuh kredensial tambahan dan lebih mudah menduplikasi aturan atau melampaui izin. | KATALIS cukup menerima data yang diperlukan siswa. Webpersama memegang kredensial database, akses admin, dan migrasi. |
| Input lomba dan jadwal | **Formulir satu per satu untuk lomba + draf kalender yang ditinjau petugas (dipilih):** bisa diperiksa sebelum terbit, tetapi butuh waktu input. **Impor workbook otomatis:** lebih cepat untuk banyak baris, tetapi sel gabung, kode kelas, dan cakupan jadwal bisa salah dibaca. | Utamakan ketepatan. PDF/Excel menjadi bahan peninjauan; MVP mengecek data terstruktur yang telah disahkan, bukan membaca lampiran saat siswa mengecek. |
| Penyimpanan tanggal | **Tanggal lokal tanpa jam untuk kehadiran/blok (dipilih):** sesuai jadwal sekolah, mudah dibandingkan. **Timestamp untuk seluruh data:** bisa mencatat jam tepat, tetapi konversi zona waktu bisa menggeser hari. | Pakai timestamp hanya untuk kejadian yang butuh jam, seperti publikasi, pengajuan, dan tenggat yang mencantumkan jam resmi. Cek MVP tidak menilai bentrok per jam. |
| Hosting KATALIS | **Proyek terpisah pada penyedia yang sudah dipakai (kandidat):** alur rilis lebih familier; kuota, ketentuan pemakaian, dan pemilik belum diverifikasi. **Host lain yang disetujui:** rilis tetap mandiri, tetapi butuh pengaturan dan pemelihara tambahan. | Putuskan setelah verifikasi target Rp0. Pengembangan lokal dengan data fiktif bisa berjalan sebelum host dipilih. |

### Yang sudah diketahui dari repo Webpersama

`package.json` mencatat Next.js 16, Payload 3, adapter PostgreSQL, npm, dan persyaratan Node `>=22.23.5` untuk repo induk. `src/payload.config.ts` memakai koleksi `Users` untuk admin dan membaca koneksi PostgreSQL dari variabel `DATABASE_URI`. README menyebut Supabase dan Cloudflare R2; `vercel.json` menunjukkan konfigurasi Vercel. Ini bukti konfigurasi repo, bukan konfirmasi paket aktif, kuota, status produksi, atau lingkungan uji. Versi Next.js dan Node aplikasi anak dikunci saat setup setelah mencocokkan dukungan host.

## Project Setup Checklist

- [ ] Konfirmasi pemilik repositori aplikasi anak, pengelola Webpersama, dan pemilik perubahan skema. Pertahankan pemisahan kode/rilis kedua aplikasi dan simpan keputusan dalam Git.
- [ ] Siapkan dua aplikasi lokal dengan port berbeda dan PostgreSQL uji yang terisolasi, berisi data fiktif. Gunakan pengaturan uji Webpersama; cek target koneksi sebelum menjalankan app, build, atau migrasi. Jangan salin kredensial atau data siswa produksi.
- [ ] Pakai OpenCode untuk menulis dan menjelaskan kode. Mulai dari contoh tanggal fiktif dan satu lomba dengan dua tahap, lalu jalankan kedua aplikasi bersama.
- [ ] Aplikasi anak hanya memerlukan alamat server Webpersama dan, jika digunakan, kredensial layanan terbatas khusus lingkungan di sisi server. Jangan beri KATALIS `DATABASE_URI`, `PAYLOAD_SECRET`, atau kredensial R2. Jangan simpan rahasia di Git, browser, atau log.
- [ ] Pastikan akses repo, rilis, dan domain dapat diserahterimakan kepada pengelola yang berwenang. Tidak ada akun baru yang wajib dibuat pada tahap desain.

### Perintah dan verifikasi lingkungan

| Tujuan | Webpersama yang sudah ada | Aplikasi KATALIS |
|---|---|---|
| Setup | `npm ci` dari root Webpersama, memakai lockfile yang ada | TBD setelah proyek dan lockfile dibuat |
| Jalankan lokal | `npm run dev` | TBD setelah script dan port dipilih |
| Pemeriksaan tipe | `npx tsc --noEmit` setelah dependensi terpasang | TBD setelah konfigurasi TypeScript tersedia |
| Lint dan build | `npm run lint` dan `npm run build` | TBD setelah script tersedia |
| Tes | Belum ada script `test` di `package.json`; pengujian manual dan otomatis direncanakan di bawah | TBD setelah alat dan script tes disepakati |
| Perubahan Payload | `npm run generate:types` dan `npm run generate:importmap` jika konfigurasi memerlukannya; dokumentasi repo mencatat `npx payload migrate:create` dan `npx payload migrate` | Tidak menjalankan migrasi |

Perintah di tabel adalah rujukan; tidak dijalankan dalam tahap desain ini. JSON akhir ditujukan untuk aplikasi anak, sehingga perintahnya masih kosong. Build yang memerlukan data harus memakai layanan uji atau data fiktif, sesuai lingkungan.

## Building Your Features

### 1. Info dan pendaftaran lomba — P0

**Kompleksitas: sedang.** Tambahkan koleksi lomba KATALIS di Payload, terpisah dari koleksi event Webpersama. Admin mengisi satu lomba per formulir: nama, penyelenggara, sumber resmi, syarat, biaya jika ada, jalur daftar, tenggat, dan daftar tanggal wajib hadir. Tiap tanggal dapat diberi label seperti *Penyisihan* dan *Final*. Formulir menyediakan draf, ringkasan untuk diperiksa, dan terbit. Data yang belum lengkap boleh diterbitkan jika syarat publikasi lainnya terpenuhi dan bagian yang belum pasti ditandai jelas.

- **Validasi sisi server:** jangan terima tanggal kalender yang tidak sah; gunakan daftar tanggal wajib hadir yang unik untuk perhitungan, sambil mempertahankan label tahap yang relevan. Untuk daftar mandiri, wajib ada tautan HTTPS penyelenggara yang ditinjau admin. Untuk pengajuan internal, cek status terbuka dan tenggat internal yang ditetapkan sekolah saat menerima kiriman, bukan hanya saat halaman dibuka. Jika sumber hanya menyebut tanggal tenggat penyelenggara, tampilkan tanggal itu tanpa menjanjikan jam penutupan. Publikasi atau perubahan menyimpan waktu dan petugas yang melakukan tindakan.
- **Jalur daftar mandiri:** tampilkan **Buka pendaftaran resmi**. Klik tautan tidak mengubah status menjadi terdaftar.
- **Jalur sekolah:** tampilkan **Ajukan lewat sekolah**. Webpersama menghitung ulang hasil untuk kelas dan tanggal wajib hadir dari data server. Simpan pengajuan, referensi revisi lomba/jadwal, dan hasil cek bersama; tampilkan konfirmasi **Pengajuan diterima KATALIS** setelah berhasil disimpan. Cegah pengajuan ganda akibat kirim ulang memakai kunci pengiriman yang unik untuk operasi tersebut dan batas unik di database. Pengajuan yang bentrok atau belum pasti masuk peninjauan petugas; sistem tidak memberi izin otomatis atau menganggap larangan lab dapat diabaikan.
- **Tes prioritas:** draf tidak terlihat siswa; ringkasan publik sesuai input admin; tenggat bukan tanggal hadir; publikasi dengan tanggal belum lengkap menampilkan statusnya; dua jalur daftar menghasilkan status berbeda; pengajuan setelah ditutup ditolak; kirim ulang setelah respons terputus tidak membuat pengajuan baru untuk operasi yang sama.

### 2. Kalender blok dan cek bentrok per kelas — P0

**Kompleksitas: sedang–tinggi.** Petugas kurikulum atau petugas lain yang ditunjuk menyiapkan kalender draf di panel Webpersama lalu menerbitkannya setelah disahkan sekolah. Setiap versi menyimpan kelas, tahun ajaran, semester, rentang periode, cakupan data yang sudah diperiksa, sumber, dan catatan revisi. Kalender siswa bisa dibuka langsung dari **Cek Jadwal** dan dipakai dari detail lomba. Jika tersedia, tampilkan blok hari ini dan versi atau tanggal pembaruan.

**Aturan tanggal dan semester:**

1. Terima dan validasi tanggal wajib hadir sebagai tanggal lokal Makassar `YYYY-MM-DD`. Jaga tanggal dalam format kalender yang sama sampai ke respons; jangan mengubah tanggal tanpa jam menjadi tanggal UTC lalu memotong bagian harinya. Gunakan `Asia/Makassar` untuk menentukan hari ini dan menafsirkan waktu lokal yang memang memiliki jam.
2. Untuk **setiap** tanggal wajib hadir, cari semester dan versi kalender terbit yang disahkan untuk kelas yang dipilih dan mencakup tanggal tersebut. Jangan memakai semester saat siswa membuka situs atau menebak dari bulan. Jika versi baru menggantikan versi lama, pertahankan riwayatnya untuk peninjauan. Publikasi harus atomik dan menolak dua semester aktif yang tumpang tindih untuk kelas yang sama; pembaca melihat satu versi terbit yang konsisten.
3. Jika tanggal berada dalam blok lab, termasuk tanggal awal, akhir, dan hari tanpa praktikum, hasil tanggal itu **Bentrok — blok lab**. Untuk ujian, gunakan rentang yang disahkan berdasarkan aturan yang diputuskan sekolah. Selama aturan belum jelas, tanggal yang mungkin terdampak tidak boleh dinyatakan bebas. Data periode yang tidak terbit, tanggal di luar cakupan yang telah divalidasi, dan tanggal wajib hadir yang belum lengkap menghasilkan **Belum bisa dipastikan** untuk bagian terkait. Baris kosong bukan bukti hari bebas.
4. Jika satu tanggal pasti bentrok, hasil lomba **Bentrok**; tampilkan juga tanggal lain yang belum pasti. Jika tidak ada bentrok yang diketahui tetapi data belum lengkap, hasil **Belum bisa dipastikan**. Hanya jika semua tanggal wajib diketahui, tercakup, dan tidak bentrok, tampilkan **Tidak bentrok menurut jadwal — bukan izin resmi sekolah**.
5. Pengecekan berikutnya memakai revisi terbit terbaru untuk tanggal terkait. Saat petugas membuka antrean atau mengambil keputusan atas pengajuan, server membandingkan ulang hasil per tanggal dengan rekaman awal atau hasil yang terakhir ditinjau. Jika hasil atau alasan berubah, tandai **Perlu ditinjau ulang** sebelum petugas melanjutkan; jangan hapus, menyetujui, atau menolak otomatis. Saat menyimpan keputusan, pastikan versi yang ditinjau belum berubah; minta petugas memuat ulang jika sudah berubah. Ini tidak butuh sinkronisasi kalender atau pekerjaan latar belakang untuk MVP.

**Contoh fiktif:** penyisihan 10 Desember 2026 dan final 14 Januari 2027. Bila penyisihan berada pada hari terakhir blok lab gasal dan kalender genap belum terbit, hasil keseluruhan **Bentrok**; tampilkan juga **14 Januari: Belum bisa dipastikan**. Ketika kalender genap terbit, admin tidak perlu memasukkan ulang lomba. Tanggal Desember tetap diperiksa terhadap kalender gasal.

**Tes prioritas:** hari sebelum/awal/akhir/setelah blok, hari tanpa praktikum, beda kelas pada tanggal sama, lomba lintas semester dan tahun kalender, jadwal genap belum terbit, tanggal lomba berubah, 29 Februari sah/tidak sah, tanggal kosong, versi draf tidak berlaku, serta revisi yang mengubah pengajuan dan waktu sekitar pergantian hari Makassar.

### 3. Kanal aspirasi privat — P0

**Kompleksitas: tinggi untuk izin dan perlindungan data.** Formulir saran umum menjelaskan penerima, tujuan, dan rujukan untuk laporan sensitif atau mendesak. Nama tidak wajib. Formulir tidak menjanjikan anonimitas penuh. Tidak ada lampiran, pelacakan status siswa, atau notifikasi otomatis.

- Kirim pesan melalui server KATALIS ke endpoint khusus Webpersama. Validasi panjang dan format, simpan sebagai teks biasa, dan batasi percobaan kirim di sisi server dengan data teknis minimum. Awali dengan mekanisme yang sesuai host dan berlaku lintas instans; jangan mengandalkan penghitung dalam memori proses serverless. Jika pengiriman terputus, kunci pengiriman mencegah pesan yang sama tercatat dua kali untuk satu percobaan. Setelah server memastikan pesan tersimpan, kembalikan konfirmasi singkat tanpa isi maupun data pengirim.
- Hanya kepala sekolah atau guru yang ditunjuk boleh membaca isi lewat koleksi privat di panel Webpersama. Admin lomba dan petugas kalender tidak mendapat akses isi. Jangan masukkan isi, identitas, atau badan permintaan ke log, analitik, cache, atau tampilan publik.
- **Tes prioritas:** pesan fiktif tanpa nama sampai ke peran yang benar; pengunjung, admin lomba, dan petugas kalender gagal membaca isi baik dari panel maupun API; penyimpanan gagal tidak menampilkan konfirmasi palsu. Batasi pilot dengan pesan fiktif sampai sekolah menyetujui petugas, rujukan, privasi, retensi, dan penghapusan termasuk cadangan.

## Design Implementation

Gunakan warna, tipografi, dan identitas Webpersama sebagai rujukan utama. Sumber yang bisa diperiksa: `src/app/globals.css`, `src/app/(frontend)/layout.tsx`, dan `src/components/site/site.module.css`. Gunakan CSS Modules dan token CSS pada aplikasi anak agar rilis tampilannya mandiri. Ambil elemen identitas yang diperlukan; jangan menyalin struktur halaman ataupun animasi situs induk sebagai syarat MVP.

- **Beranda:** tiga aksi yang mudah dipindai di HP: **Lihat Lomba**, **Cek Jadwal**, dan **Kirim Aspirasi**.
- **Detail lomba dan kalender:** label pemilih kelas yang jelas, tenggat dan kehadiran ditampilkan terpisah, hasil menyebut tanggal serta alasannya dalam teks. Tampilkan daftar tanggal yang dapat dibaca di layar kecil; jangan memaksa kalender lebar menjadi satu-satunya tampilan.
- **Formulir:** pesan kesalahan menunjuk kolomnya, fokus dan urutan keyboard jelas, serta konfirmasi dapat dipahami tanpa warna. Verifikasi di HP dan desktop, layar 320 CSS px, zoom teks, keyboard, kontras, dan reduced motion. WCAG 2.1 AA adalah target, bukan klaim hasil uji. Panduan web spesifik diterapkan dan dicatat saat UI dibangun.

## Database & Data Storage

Semua koleksi yang diusulkan berada di satu PostgreSQL produksi Webpersama. Nama koleksi dan rute berikut adalah rancangan untuk Part 4 dan pembangunan, bukan antarmuka yang sudah tersedia.

| Data | Isi dan hubungan |
|---|---|
| **Lomba** dan **tanggal wajib hadir** | ID lomba, ringkasan dan sumber resmi, jalur daftar, tenggat, status terbit/buka, kelengkapan tanggal, dan revisi. Satu lomba bisa memiliki beberapa tanggal wajib hadir dengan label tahap. |
| **Kelas**, **periode semester**, dan **versi jadwal kelas** | Kunci kelas stabil dalam tahun ajaran, kode dari sekolah, batas semester, rentang cakupan yang disahkan, sumber, petugas, dan status versi. Satu kelas-periode menunjuk paling banyak satu versi terbit yang berlaku. Simpan versi sebelumnya; jika kelas berganti kode, pemetaan harus disahkan sekolah. |
| **Rentang kegiatan** | Versi jadwal kelas, kategori seperti `lab`, tanggal mulai/selesai inklusif, dan rujukan. Rentang ujian yang menimbulkan bentrok hanya dipakai setelah aturannya disahkan. |
| **Pengajuan lomba** | Lomba, kelas, data minimum yang disepakati sekolah, kunci kirim, hasil cek awal dan versinya, serta hasil peninjauan petugas. Tidak menyimpan status terdaftar di penyelenggara berdasarkan klik tautan. |
| **Aspirasi** | Isi, nama opsional, waktu terima, kunci kirim, dan data penanganan minimal. Koleksi privat, tanpa relasi langsung ke data lomba atau kalender. |

Validasi format tanggal, urutan rentang, cakupan dalam semester, dan relasi kelas-periode yang sah. Simpan tanggal tanpa jam sebagai nilai kalender kanonis di Payload; pilih pemetaan tipe fisik setelah memastikan perilaku adapter versi terpasang dengan tes bolak-balik. Prioritaskan indeks pada kelas dan periode, versi aktif, tanggal yang terkait lomba, serta kunci kirim yang unik. Periksa definisi koleksi, batas unik, dan migrasi bersama pemilik Webpersama sebelum menyentuh database produksi.

### Batas akses dan kontrak layanan

| Layanan Webpersama yang diusulkan | Masukan dan keluaran minimum |
|---|---|
| `GET /api/katalis/v1/lomba` dan `GET /api/katalis/v1/lomba/{id}` | Hanya lomba terbit dan informasi siswa, termasuk jalur, tenggat, tanggal, dan kelengkapannya. Draf tidak dikembalikan. |
| `GET /api/katalis/v1/kalender/{idKelas}` | Kelas dan periode/rentang yang diminta; kembalikan jadwal terbit sebatas yang diizinkan sekolah, versi, dan informasi cakupan. |
| `GET /api/katalis/v1/cek-bentrok` | ID kelas dan ID lomba; server mengambil tanggal wajib dari data tepercaya. Kembalikan ringkasan, hasil dan alasan per tanggal, serta versi yang dipakai. Aturan berlaku konsisten bagi kalender siswa dan pengajuan. |
| `POST /api/katalis/v1/pengajuan` | ID lomba, kelas, data minimum sesuai keputusan akses siswa, dan kunci pengiriman. Kembalikan status penerimaan; jangan kembalikan data pengajuan siswa lain. |
| `POST /api/katalis/v1/aspirasi` | Isi, nama opsional, dan kunci pengiriman. Kembalikan konfirmasi tanpa isi. Tidak ada endpoint baca aspirasi di API siswa. |

**Hak akses petugas:** pakai autentikasi admin Payload yang sudah ada. Tetapkan kemampuan menerbitkan lomba, menerbitkan jadwal, meninjau pengajuan, dan membaca aspirasi secara eksplisit. `Users.ts` saat ini punya `kelompok`; nilai ini tidak otomatis memberi akses aspirasi. Batasi perubahan hak akses ke pengelola yang ditunjuk. Untuk interaksi atas nama pengguna, teruskan identitas sah ke Payload dan tetapkan `overrideAccess: false` secara eksplisit pada operasi Local API yang mendukungnya. Izin diperiksa di server termasuk jalur REST/GraphQL bawaan, bukan sekadar menyembunyikan menu. Pastikan endpoint bawaan koleksi privat tidak membuka jalur tulis yang melewati aturan endpoint khusus.

**Akses siswa:** kalender Gasal terbit dapat dilihat tanpa akun. Akun untuk pengajuan internal memakai NIS asli dan aktivasi didampingi petugas. Siswa menunjukkan referensi pada perangkat yang akan dipakai; hanya petugas yang ditunjuk di Webpersama yang menyetujui setelah memeriksa identitas. Referensi berlaku 10 menit dan siswa tidak perlu mengetiknya. NIS sebagai sandi awal hanya berlaku pada aktivasi yang disetujui; login biasa memakai sandi baru. Jangan menganggap ID kelas sebagai bukti identitas. Akun belum dibuka di Production; pengajuan nyata menunggu kebijakan sekolah. Jika sekolah mengizinkan formulir aspirasi tanpa akun, hak kirim tetap terpisah dari hak baca. Kredensial layanan akun KATALIS tidak memberikan hak baca aspirasi atau akses admin. Permintaan perubahan dari browser harus berasal dari domain yang tepat.

**Saat layanan gagal:** bedakan input tidak sah, akses ditolak, sumber tak tersedia, dan kalender belum lengkap. Saat server tidak dapat dihubungi, tampilkan pesan untuk mencoba lagi; jangan mengganti kegagalan dengan hasil “Tidak bentrok”. Respons sensitif dan hasil cek versi aktif tidak disimpan di cache bersama untuk MVP. Simpan kode operasi dan jenis kegagalan secukupnya tanpa isi pesan atau data siswa.

## AI Assistance Strategy

Gunakan **OpenCode** sebagai satu asisten pengembangan untuk kode dan penjelasan. Kerjakan per fitur: baca PRD, desain ini, dan aturan repo; jelaskan file serta perilaku yang berubah; buat atau revisi kode sesuai tahap yang disetujui; jalankan pemeriksaan dan paparkan hasil. Contoh arahan: “Buat cek bentrok dari tanggal fiktif lintas semester. Jelaskan kenapa tanggal tidak dikonversi menjadi UTC dan tunjukkan cara menguji hari terakhir blok.” Saat memperbaiki error, pakai rangkaian reproduksi dan data fiktif. Jangan masukkan rahasia atau data siswa nyata ke prompt.

**AI di produk:** tidak ada. Cek tanggal deterministik; tidak perlu model, API AI, atau orkestrasi agen. **Builder exit review:** tidak berlaku, karena proyek berupa kode yang dikelola lewat Git dan dapat dibangun lokal. Pilihan alat di bagian ini tidak mengaktifkan pengembangan, pemasangan, atau rilis otomatis.

## Deployment Plan

1. **Lokal:** siapkan lingkungan PostgreSQL uji yang terisolasi dan verifikasi input admin, cek tanggal, serta hak akses. Pastikan pembuatan aplikasi anak dan perubahan Webpersama masing-masing dapat dibangun tanpa rahasia produksi.
2. **Uji sebelum rilis:** sesuai arahan pengguna, jalankan pengujian lokal dan rilis langsung ke Production setelah siap. Jangan arahkan lingkungan uji ke database produksi. Uji panel, integrasi antarsitus, dan alur publik yang terdampak.
3. **Migrasi dan rilis layanan Webpersama:** pemilik migrasi yang ditunjuk meninjau perubahan tambahan, menguji backup/pemulihan, lalu menerapkan migrasi dan merilis layanan kompatibel terlebih dahulu. Pertahankan kompatibilitas kontrak `v1` selama rilis KATALIS bergantian dan uji alur Webpersama lama yang terdampak, termasuk login admin dan publikasi konten biasa.
4. **Rilis KATALIS mandiri:** setelah host, domain, kuota, dan akses disetujui, arahkan ke lingkungan Webpersama yang sesuai. Uji ulang dua jalur daftar, kalender, dan izin aspirasi. Sebelum menerima data nyata, selesaikan keputusan kebijakan sekolah dan batas biaya.
5. **Pemulihan:** jika rilis tampilan gagal, kembalikan rilis KATALIS yang terakhir berfungsi. Jika masalah ada di layanan Webpersama, hentikan sementara operasi yang terdampak atau kembalikan kode Webpersama yang kompatibel. Jangan otomatis menghapus tabel atau memutar balik migrasi yang sudah menerima pengajuan atau aspirasi; pemilik migrasi menilai langkah pemulihan berdasarkan backup dan data yang masuk.

## Cost Breakdown

| Pos | Rencana | Yang harus diverifikasi |
|---|---|---|
| Pengembangan lokal dan OpenCode | Gunakan perangkat dan akses yang sudah tersedia; tidak menganggarkan langganan baru. | Batas pemakaian alat yang dipakai tim. Tidak ada biaya AI di produk. |
| Hosting aplikasi anak dan layanan Webpersama | Kandidat: proyek rilis terpisah pada kapasitas yang diizinkan pengelola. | Paket, ketentuan penggunaan proyek sekolah, jumlah proyek, rilis preview, transfer, eksekusi, perilaku saat mencapai batas, dan siapa mengontrol tagihan. [Vercel Pricing](https://vercel.com/pricing) · [Panduan pemakaian Vercel](https://vercel.com/docs/limits/fair-use-guidelines) |
| PostgreSQL Webpersama | Gunakan database produksi yang sudah ada. Uji memakai lingkungan lokal atau uji yang terisolasi. | Paket Supabase aktif, ukuran data, koneksi, transfer, retensi, dan cadangan. [Supabase Pricing](https://supabase.com/pricing) · [Supabase Billing](https://supabase.com/docs/guides/platform/billing-on-supabase) |
| Domain, media, dan layanan tambahan | Pakai alamat yang sudah dikuasai jika disetujui. Tidak ada bucket baru, pembayaran, atau layanan notifikasi berbayar dalam MVP. | Hak domain, HTTPS, biaya tambahan aktual, dan mekanisme pembatasan kirim yang dapat dijalankan pada host terpilih. |

**Target tambahan: Rp0, belum terverifikasi.** Rujukan paket publik dicek 30 November 2026; dashboard paket, pemakaian, kelayakan akun, dan tagihan Webpersama tidak diperiksa. Jika pilot online memerlukan biaya tambahan, lanjutkan verifikasi lokal sambil menunggu keputusan pengelola. Tidak ada estimasi minggu, performa, atau kapasitas pengguna yang dianggap pasti.

## Scaling, Maintenance & Important Limitations

- Setelah pilot, catat kegagalan layanan, waktu respons cek jadwal, dan pemakaian host/DB tanpa isi aspirasi. Ukur dahulu sebelum menambah cache, layanan, atau mengubah paket. Sebelum menerima trafik lebih luas, periksa kapasitas yang juga dipakai Webpersama.
- Setiap semester, petugas menyiapkan draf, mencocokkan tanggal dan kelas dengan sumber resmi, menerbitkan versi baru, dan menyimpan jejak revisi. Jika kalender belum tersedia, hasil yang belum pasti tetap terlihat. Admin lomba memeriksa ulang sumber jika penyelenggara mengubah tanggal atau jalur daftar.
- Cek hanya menilai tanggal yang diketahui dan aturan yang disahkan. Ia tidak mengurus izin, tidak mengonfirmasi registrasi di penyelenggara, dan tidak menggantikan jalur sekolah untuk laporan sensitif. Persiapkan handover petugas dan prosedur penghapusan data sebelum peluncuran.

## Learning Resources

- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers); untuk Webpersama, periksa juga panduan versi terpasang di `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`.
- [Payload Access Control](https://payloadcms.com/docs/access-control/overview) dan [Payload Migrations](https://payloadcms.com/docs/database/migrations). Pastikan rujukan teknis cocok dengan Payload 3 di repo, khususnya perilaku Local API.
- [Vercel Environments](https://vercel.com/docs/deployments/environments), jika Vercel dipilih sebagai host. Pelajari dengan dua lingkungan terpisah dan data fiktif.

## Open Questions (TBD)

- **Kalender dan ujian:** jadwal terbaru gasal/genap, pemetaan kode kelas, cakupan hari yang disahkan, dan apakah larangan ujian berlaku pada hari ujian atau sepanjang minggu. Siapa yang menerbitkan jadwal? Apakah jadwal boleh dilihat tanpa akun?
- **Akun, pengajuan, dan izin:** konfirmasi cakupan daftar resmi dan petugas aktivasi serta pemulihan akun. Apa data minimum pengajuan, kapan pengajuan internal ditutup, siapa peninjau, siapa berwenang memberi izin, dan adakah pengecualian resmi? Aturan larangan sepanjang blok lab tetap berlaku.
- **Aspirasi:** siapa penerima dan pengganti resmi, jalur mendesak/sensitif, aturan akses dan penghapusan, retensi cadangan, dan penanganan data anak yang ditetapkan sekolah? Verifikasi batas kirim yang tidak menghalangi siswa pada jaringan bersama.
- **Operasional:** siapa pemilik repo, domain, tagihan, dan migrasi; host dan alamat KATALIS; paket dan kuota efektif; cara perlindungan koneksi antarsitus, lingkungan uji, pemulihan cadangan, dan akses pengelola yang diizinkan?
- **Setup dan tes:** versi Node/Next.js aplikasi anak, script `setup`, `dev`, `test`, `typecheck`, `lint`, `build`, serta alat tes yang cocok dengan kedua repo. Lengkapi JSON perintah ketika proyek anak punya perintah nyata. Konfirmasi perangkat pilot dan target performa dari pengukuran.

## Success Checklist & Definition of Technical Success

- [ ] Ketiga fitur wajib berjalan dari dua aplikasi. KATALIS dapat dirilis mandiri; satu panel admin dan satu database produksi tetap di Webpersama.
- [ ] Lulus uji aturan tanggal dan lintas semester, skenario data tidak lengkap, revisi jadwal, serta alur admin dari draf sampai terbit. Cek ulang pengajuan saat versi atau hasil berubah.
- [ ] Lulus uji akses per peran dari panel dan layanan data, penolakan input salah, kirim ulang, kegagalan penyimpanan, dan alur normal Webpersama yang terdampak. Uji perangkat dan akses keyboard sebelum rilis.
- [ ] Uji coba: minimal **4 dari 5 siswa** menemukan lomba, mengecek jadwal, dan memilih jalur yang benar tanpa bantuan. Semua aspirasi fiktif diterima petugas; admin lomba tidak bisa membaca isinya.
- [ ] Pengelola memahami cara memperbarui lomba, menerbitkan jadwal baru, menjalankan pemeriksaan, dan memulihkan rilis. Sekolah menyetujui petugas dan kebijakan; pemilik layanan memastikan tidak ada biaya tambahan sebelum pilot online atau rilis yang membutuhkan kapasitas tersebut.

---
*Technical Design for: KATALIS MVP — 30 November 2026.*\
*Pendekatan: website terpisah dengan layanan data, admin, dan PostgreSQL di Webpersama.*\
*Waktu: fleksibel; estimasi belum disepakati. Biaya tambahan: target Rp0, belum diverifikasi.*

---
## Handoff Context
<!-- Summary for the next workflow step. Keep this block with the saved document. -->
- Stage: techdesign
- App name: KATALIS
- User level: A (vibe-coder)
- Target platform: web terpisah, mengutamakan HP; dapat dirilis mandiri
- Budget: target Rp0 biaya tambahan; tidak menjanjikan paket gratis produksi
- Timeline: fleksibel, tanpa tenggat tetap
- AI in product scope: no; AI hanya membantu pengembangan
- Chosen stack: Next.js App Router dan TypeScript untuk siswa; CSS Modules dan token Webpersama; layanan Next.js dan Payload CMS pada Webpersama; akun petugas Payload; satu PostgreSQL produksi Webpersama; autentikasi siswa, host, dan alamat KATALIS TBD; tanpa database, panel, atau penyimpanan media baru
- AI coding tool: OpenCode untuk menulis dan menjelaskan kode serta cara menguji
- Constraints: prioritaskan ketepatan cek tanggal dan kemudahan input admin; lindungi data siswa; visual bersih dan minimalis merujuk Webpersama; uji dengan data fiktif terisolasi; jaga rilis Webpersama
- Decisions: opsi B lewat layanan Webpersama; admin memasukkan lomba satu per satu; pendaftaran lewat tautan resmi atau pengajuan sekolah dengan peninjauan; kalender bisa dibuka per kelas dan dari detail lomba; petugas menerbitkan kalender semester di panel yang sama; cocokkan setiap tanggal wajib dengan kalender yang berlaku pada tanggal itu; seluruh blok lab bentrok; kalender belum terbit berarti belum pasti; hasil tidak bentrok bukan izin; aspirasi tanpa nama wajib, akses isi terbatas dan dengan konfirmasi; pilot 5 siswa dan pesan fiktif
- Open questions: jadwal resmi, kode kelas, aturan ujian, akses kalender, login dan data pengajuan, peninjau dan izin, penerima aspirasi, retensi dan jalur rujukan; pemilik repo/migrasi/rilis, host, alamat, paket, kuota, lingkungan uji, dan perintah aplikasi anak
- Research status: Partial research; sumber publik dan sampel kalender sekolah diperiksa; kebijakan sekolah, jadwal yang berlaku, dan kondisi akun produksi belum dikonfirmasi penuh
- Source files: docs/PRD-KATALIS-MVP.md; docs/research-KATALIS.md → docs/TechDesign-KATALIS-MVP.md

```json
{
  "schemaVersion": 1,
  "documentType": "techdesign",
  "appName": "KATALIS",
  "stack": {
    "frontend": "Next.js App Router dan TypeScript (aplikasi KATALIS terpisah)",
    "backend": "Server Next.js KATALIS; layanan server Next.js dan Payload CMS di Webpersama",
    "database": "PostgreSQL Webpersama via adapter Payload; satu database produksi",
    "auth": "Payload Auth Webpersama untuk petugas; akses dan autentikasi siswa TBD",
    "styling": "CSS Modules dan token CSS dengan acuan visual Webpersama",
    "deployment": "Rilis KATALIS terpisah; host dan alamat TBD"
  },
  "commands": {
    "setup": "",
    "dev": "",
    "test": "",
    "typecheck": "",
    "lint": "",
    "build": ""
  },
  "aiScope": "none"
}
```
