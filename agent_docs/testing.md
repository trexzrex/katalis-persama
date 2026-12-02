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

1. Dari beranda, buka **Kalender Kelas**. Pilih salah satu kelompok **Gasal**, lalu bandingkan jadwal dengan peta blok dan agenda sekolah dengan PDF lokal.
2. Ganti ke **Genap**: agenda PDF masih tampil, dengan pesan bahwa peta blok per kelas belum tersedia.
3. Di **Tantangan Inovasi Kimia**, cek ketidakpastian untuk setiap tanggal wajib hadir. Tenggat tidak ikut dicek.
4. Di **Tantangan Poster Sains**, pilih beberapa kelompok dan cocokkan hasil dengan peta blok lokal. Catatan izin hanya tampil pada hasil tidak bentrok.
5. Jika file data dan tes jadwal lokal tersedia, atur `NODE_ENV=development`, lalu jalankan `node --test tests/school-schedule.test.mjs`. Skenario mencakup rentang inklusif, konflik dan ketidakpastian lintas semester, agenda ujian per kelompok, serta pergantian hari WITA.

Impor dan transkripsi lampiran sekolah tersedia di lingkungan lokal. Nama pengajar, tanda tangan, dan file sumber mentah tidak ditampilkan. Rilis sekolah masih membutuhkan konfirmasi versi dan aturan ujian.

**Hasil 1 Desember 2026:** seluruh entri impor cocok dengan workbook lokal. Tujuh tes jadwal lulus dengan zona `America/Los_Angeles`, bersama typecheck, lint, dan build. Edge memverifikasi pemilih kelompok, gasal/genap, alasan setiap tahap, kelompok tidak valid, alur sentuh dan keyboard (termasuk tanpa JavaScript), reflow, dan pembesaran teks 200%. Axe-core tidak menemukan pelanggaran pada tampilan kalender gasal/genap dan hasil cek lomba. HP fisik dan pembaca layar belum diuji.

**Uji ulang setelah tambah contoh poster:** sembilan tes jadwal, typecheck, lint, dan build lulus. Edge pada 320 CSS px tanpa JavaScript memverifikasi dua entri katalog, ketiga status, alasan remedial/genap yang baru, dan tidak ada gulir horizontal pada hasil yang diuji.

**Modern Web Guidance:** `forms` — “always associate `<label>` with its input using `for` and `id`”; `capture-location-agnostic-data` — “identify time zones by IANA name”. Jadwal disimpan sebagai tanggal ISO tanpa jam, sementara hari ini dihitung dengan `Asia/Makassar`.

## Publikasi lomba dari Webpersama

1. Jalankan kedua aplikasi dengan [konfigurasi uji lokal](tech_stack.md#integrasi-katalog-uji-lokal). Masuk sebagai admin uji, lalu buka **KATALIS → Lomba KATALIS** di panel Webpersama.
2. Buat lomba fiktif. Gunakan `https://example.test/info` sebagai sumber dan `https://example.test/daftar` untuk jalur mandiri. Isi presentasi `2026-11-25` dan sisakan tanggal final kosong. Simpan sebagai **Draf**. Lomba tidak boleh terlihat di katalog siswa.
3. Terbitkan dan muat ulang katalog. Buka entri **Uji panel**, lalu cek jadwal menggunakan data lokal. Final tetap **Belum diumumkan** dan hasil final **Belum bisa dipastikan**. Tenggat tidak ikut dicek.
4. Ubah judul dan simpan sebagai draf lagi. Katalog tetap menampilkan judul terakhir yang terbit. Jalur mandiri menampilkan tautan simulasi; jalur sekolah memberi tahu bahwa formulir belum tersedia.
5. Jalankan `node --test tests/catalog-integration.test.mjs` dari `webpersama-anak` dengan `KATALIS_FIXTURE_PASSWORD` berisi sandi khusus admin uji `katalis-fixture@example.test`. Tes membuat akun fiktif jika database uji baru dan menghapus entri lomba yang dibuatnya.
6. Dari `webpersama`, jalankan `node --test tests/katalis-local.test.mjs` untuk memastikan konfigurasi uji yang salah ditolak. Tes ini tidak membuka koneksi database.

## Vercel

`node --test tests/release-schedule.test.mjs` memeriksa build tanpa data dan cek bentrok dengan paket contoh tanpa lampiran. Pada Preview, `/kalender` dan cek bentrok menjelaskan bahwa data jadwal belum tersedia. Pada Production dengan paket gasal yang diizinkan, pilih kelompok dan cocokkan hasil cek dengan data lokal. Pilih semester genap dan pastikan pesan data belum tersedia tampil. Katalog Vercel tetap memuat dua entri **Contoh**.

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
- Pilot MVP: catat apakah minimal **4 dari 5 siswa** menyelesaikan alur lomba tanpa bantuan. Verifikasi semua aspirasi uji sampai ke petugas dan tidak terbaca pengurus lomba. Uji alur pendaftaran nyata dan aspirasi menunggu fitur tersedia.

## Pemeriksaan publik V2 sebelum pilot

- Axe-core di Edge memeriksa enam tampilan pada lebar 320, 390, dan 1280 CSS px: beranda, katalog, hasil cek Poster, kalender bulanan, rincian beda sumber, dan Genap. Tidak ada pelanggaran otomatis atau gulir horizontal yang terdeteksi pada 18 kombinasi itu.
- Emulasi sentuh pada 320 dan 390 CSS px berhasil mengganti bulan dan membuka rincian tanggal. Bidang ketuk tanggal berukuran sekitar 38 × 44 dan 47,5 × 44 CSS px.
- Keyboard pada 320 CSS px tanpa JavaScript berhasil membuka katalog, memilih kelompok, mengecek bentrok, dan membuka bulan serta tanggal di kalender. Fokus hasil cek, rincian, dan pesan kelompok tidak valid sesuai target; label aksesibel penanda beda sumber juga terverifikasi.
- Gunakan [panduan pilot V2](pilot-katalis-v2.md) untuk uji siswa, HP fisik, dan pembaca layar.

## Hasil pilot V2

- Pengguna melaporkan **5 dari 5 siswa** menyelesaikan tugas Poster. Setelah perbedaan antara 0/5 dan 5/5 mandiri dijelaskan, tanggapan **“oke semua bisa”** dibaca sebagai **5 dari 5 mandiri**. Catatan sementara sebelumnya dikoreksi. Berdasarkan laporan itu, target **4 dari 5 tanpa bantuan** untuk tugas Poster tercapai.
- Jumlah siswa yang menyelesaikan Kalender dan Kimia, jenis HP yang dipakai, dan hasil TalkBack/VoiceOver belum dirinci.
- Panduan uji ulang memakai pertanyaan tanpa petunjuk tombol, penilaian tiap poin Poster, dan catatan langkah pertama yang membutuhkan bantuan. Skor Kalender dan Kimia dicatat terpisah.

## Pemeriksaan lanjutan Production — 2 Desember 2026

- Edge tanpa login dan JavaScript pada 320, 390, dan 1280 CSS px: dari hasil cek Poster X F2, buka kalender Gasal, ganti bulan, lalu buka 16 Desember. Rincian menampilkan dua sumber: remedial pada peta blok dan libur pada kalender pendidikan. Pemilihan tanggal lulus lewat keyboard dan emulasi sentuh.
- Kimia untuk X F2 menampilkan **Belum bisa dipastikan**. Penyisihan belum punya jadwal sesi remedial; final belum punya jadwal blok Genap per kelas. Tautan Kalender Genap mempertahankan X F2 dan menampilkan pesan bahwa jadwal blok belum terbit. Tidak ada gulir horizontal pada tampilan yang diuji. Hasil browser ini tidak dihitung sebagai hasil peserta pilot.
- Uji ulang Poster di Edge tanpa login dan JavaScript, dengan emulasi sentuh pada 320 × 568 dan 390 × 844 CSS px: detail memisahkan kedua tanggal; pengiriman X F2 memfokuskan hasil **Bentrok — blok lab**. Dari awal halaman, tautan detail Poster di katalog perlu digulir pada kedua ukuran; pemilih kelompok juga perlu digulir pada 320 × 568. Pemilih memuat 50 kelompok dalam daftar per tingkat. Ini titik untuk diamati saat uji ulang, bukan bukti letak peserta mengalami kesulitan.
- X F1 dan X F2 sama-sama menghasilkan **Bentrok**. Saat pilihan berubah, hasil dan tautan kalender masih memakai kelompok terakhir yang dikirim. Setelah dikirim, fokus, hasil, dan tautan memakai kelompok baru dan tanggal wajib hadir. Pada pilot, nilai kelompok dan tanggal yang tepat, bukan kata **Bentrok** saja.
- Ukuran saat diukur: PostgreSQL Webpersama **15.464.115 byte** (~15,5 MB), termasuk **163.840 byte** (~164 KB) untuk tabel dan indeks katalog KATALIS. Ukuran ini satu pengukuran, bukan penggunaan bulanan. Vercel terkonfirmasi Hobby; `vercel usage` mengembalikan `Costs not found` (404) dan kueri `vercel metrics` meminta Observability Plus. Supabase Management API mengembalikan 403 untuk akses yang tersedia. Untuk mengukur pemakaian rutin, ambil periode dan angka aktual dari [Vercel Usage](https://vercel.com/trex7/~/usage) dan [Supabase Usage](https://supabase.com/dashboard/org/_/usage) setelah pilot. Di Vercel, catat pemakaian tim, lalu pisahkan KATALIS dan Webpersama jika tersedia. Di Supabase, catat ukuran database dan egress (data keluar). Jangan pakai ukuran database saat ini sebagai angka egress.

## Akun siswa — uji lokal

- Login langsung berhasil hanya jika kata sandi sama persis dengan NIS terdaftar yang aktif. Tidak ada formulir atau rute ganti sandi.
- Uji PostgreSQL loopback memverifikasi penolakan sandi berbeda, sandi buatan lama, akun nonaktif, NIS tidak terdaftar, sesi lama, dan aksi ganti sandi. Uji juga memeriksa bahwa nol di depan dipertahankan, sesi baru berlaku langsung, serta keluar membatalkan sesi.
- `14` tes rute akun KATALIS lulus (`24` gabungan dengan tes sumber katalog dan paket jadwal rilis). Rute ganti sandi mengembalikan `404`.
- Kolom `must_change` dan tabel `approval` sudah dihapus pada rilis sebelumnya. Kebijakan baru tidak memerlukan migrasi atau impor ulang.
- Daftar uji pilot disetujui pengguna sebagai **953 NIS pada tabel absensi**. Ekspor HMAC memakai `--scope attendance`, yang mengabaikan halaman tanpa tabel absensi tetapi tetap menolak baris NIS kosong, ganda, rusak, atau jumlah tabel yang tidak cocok. Empat tes Python baru menjaga batas itu. File digest ditulis ke folder lokal dengan ACL pemilik saja, di luar Git.
- Impor ke PostgreSQL Production memakai URI sesi 5432 dengan `rejectUnauthorized: true` dan CA akar Supabase. Skema privat dibuat dan **953 digest** masuk; menjalankan impor kedua kali menambah 0 baris. Cadangan `pg_dump` sebelum perubahan berukuran ~457 KB dan daftar isinya diverifikasi. Tidak ada NIS mentah di repo, log, atau unggahan deploy.
- Akun siswa memakai pool koneksi sendiri (`studentPool`), bukan pool Payload, karena pool bersama dapat memakai transaction pooler yang tidak aman untuk `BEGIN` dan kunci baris. Uji integrasi memakai pool baru.

- Pemeriksaan awal PDF hanya melaporkan angka agregat. Dari 38 halaman, 25 tabel memuat 953 NIS unik. Lampiran tanpa NIS memuat 166 baris nama; 67 tidak punya kecocokan nama persis di tabel absensi. Ekspor saat itu ditahan sampai pengguna menyetujui cakupan tabel absensi.

### Verifikasi rilis login NIS — 2 Desember 2026

- TypeScript, ESLint, dan build kedua aplikasi lulus. Uji browser lokal pada 320, 390, dan 1280 CSS px dengan JavaScript mati memeriksa sandi salah, masuk langsung, tidak adanya fitur ganti sandi, serta keluar.
- Production: akun sintetis dengan hash lama bisa langsung masuk memakai NIS yang sama persis. Sandi yang berbeda, sandi buatan lama, dan sesi lama ditolak; percobaan gagal tidak membuat sesi baru. Rute ganti sandi mengembalikan `404` dan keluar mencabut sesi baru. Setelah data uji dihapus, jumlah kembali **953 akun aktif**. Tidak ada login Production dengan akun siswa nyata.
- Beranda KATALIS, `/akun`, `/kalender`, `/lomba`, dan beranda Webpersama terbuka tanpa login. API akun tanpa token dan `/akun/aktivasi` mengembalikan `404`.

## Simulasi pengajuan lewat sekolah

1. Ikuti [konfigurasi simulasi](tech_stack.md#pengajuan-jalur-sekolah--simulasi-lokal). Buka [lomba uji](http://127.0.0.1:3116/lomba/uji-pengajuan-sekolah), pilih **Ajukan lewat sekolah**, dan masuk memakai NIS fiktif sebagai NIS dan kata sandi.
2. Pilih Kelompok Uji A, B, atau C. Tenggat sekolah **5 Januari 2099 (WITA)** berbeda dari tenggat penyelenggara **10 Januari 2099**. Hasil memeriksa penyisihan **15 Januari** dan final **16 Januari**.
3. Setelah tersimpan, **Pengajuan diterima KATALIS** muncul dengan kelompok dan dua hasil tahap. A tidak bentrok; B bentrok blok lab saat penyisihan dan belum pasti saat final; C belum pasti pada kedua tahap. Keterangan **Bukan izin resmi sekolah** hanya muncul pada hasil keseluruhan tidak bentrok. Penerimaan tidak mendaftarkan siswa ke penyelenggara.
4. Muat ulang dan kirim ulang. Kelompok dan hasil pertama tetap sama. Buka [panel peninjau](http://127.0.0.1:3117/admin/pengajuan-uji) memakai akun peninjau fiktif. Periksa kedua tahap, revisi jadwal, dan jumlah catatan. Coba buka panel yang sama dengan akun admin uji tanpa penugasan.

Untuk mencoba pengiriman baru pada database hasil uji ini, gunakan akun fiktif `00017004`; tiga akun sebelumnya sudah punya catatan. Kata sandi akun uji sama persis dengan NIS, termasuk nol di depan. Menjalankan seed ulang tidak menghapus pengajuan.

**Hasil:** Edge tanpa JavaScript pada 320, 390, dan 1280 CSS px lulus untuk masuk, memilih kelompok, mengirim, fokus hasil, memuat ulang, dan keluar. Uji dengan sesi kedaluwarsa meminta masuk kembali. Saat PostgreSQL uji menolak simpan, pilihan tetap terisi dan tidak ada catatan atau konfirmasi palsu. Setelah kirim ulang tetap ada tiga catatan untuk tiga akun fiktif. Uji PostgreSQL juga memeriksa dua kiriman serentak untuk satu akun.

Panel peninjau lulus pada 320, 390, dan 1440 CSS px. Panel menampilkan hasil kedua tahap tanpa gulir horizontal. Admin tanpa penugasan dan pengunjung tanpa login tidak menerima catatan. Koleksi pengajuan tidak tersedia melalui REST atau skema GraphQL Payload. Audit fungsi, desain, dan evaluasi dilakukan terpisah. Uji ini tidak melibatkan siswa nyata, HP fisik, atau pembaca layar.

**Akses LAN:** dengan `KATALIS_LOCAL_LAN=1` dan kedua server di `0.0.0.0`, alur siswa tanpa JavaScript dan panel peninjau lulus lewat `http://192.168.100.8:3116` dan `http://192.168.100.8:3117`. Origin privat pada port lain, IP publik, dan permintaan tanpa flag LAN ditolak. Ini baru diuji dari komputer yang sama melalui IP LAN, bukan dari HP atau perangkat kedua.

## Pengajuan uji Production — 2 Desember 2026

- Demo `/demo` dihapus. Rute demo dan `/api/katalis/demo` mengembalikan `404`; schema `katalis_demo` sudah dihapus dari database Production.
- Alur nyata `/akun` → `/akun/pengajuan` diaktifkan di Production dengan `KATALIS_APPLICATION_TEST=1`. Login `00017001` (sandi sama dengan NIS) mengarah ke formulir, kirim **Kelompok Uji B** menyimpan pengajuan, dan muat ulang menampilkan **Bentrok** pada penyisihan serta **Belum bisa dipastikan** pada final. Akun `00017002`–`00017004` masih kosong untuk uji berikutnya.
- Panel peninjau membaca catatan lewat Payload Webpersama untuk akun peninjau yang ditunjuk pada `katalis_private.application_fixture` (id `1`). Tidak ada aksi setujui atau tolak.
- Perlindungan: kirim lintas situs `403`; tanpa `Authorization` endpoint pengajuan `404`; lomba uji tidak muncul di `/lomba` dan detailnya tidak menampilkan data uji; `/`, `/akun`, `/lomba`, `/kalender` tetap `200`.
- 953 akun siswa nyata tidak diubah. Empat akun uji ditandai di `katalis_private.application_test_student` agar dapat dihapus tanpa menyentuh akun lain.
- `node --test tests/school-application.test.mjs` lulus `9` tes di KATALIS; `node --test tests/katalis-application-live.test.mjs` lulus `2` tes di Webpersama. `npm run typecheck` dan `npm run lint` KATALIS lulus; `next typegen` + `tsc --noEmit` Webpersama lulus.
- Rilis: KATALIS `023d2e0` (`dpl_4RWidrUnS1S3LtrGb31gCrbbD8L9`), Webpersama `6ca30e5` (`dpl_pvkjio700-trex7.vercel.app`). Rute seed sekali pakai dan token seed sudah dihapus.
