# Permintaan Riset KATALIS

## Tujuan

Lakukan riset untuk membantu saya menentukan desain awal dan alur kerja **KATALIS — Kanal Terpadu Akses Lomba dan Aspirasi Siswa**. Saya seorang vibe-coder dengan pengalaman coding terbatas. Gunakan bahasa Indonesia yang mudah dipahami. Ini tahap riset sebelum PRD, bukan permintaan untuk menulis kode atau mengubah sistem yang sudah berjalan.

## Konteks yang sudah disepakati

- KATALIS adalah website anak Webpersama untuk siswa SMK SMAK Makassar, dikelola anggota Persama (organisasi siswa di sekolah). Salah satu tujuan Persama periode ini adalah meningkatkan prestasi lomba. Saat ini siswa mencari informasi lomba sendiri dan menyampaikan aspirasi lewat kotak fisik di sekolah.
- KATALIS memakai **database dan panel admin Webpersama yang sama**. Tidak ada panel admin kedua. Stack, struktur database, hak akses saat ini, login siswa, dan alamat situs belum dikonfirmasi. Jangan menebaknya atau meminta kredensial.
- Tiga fitur wajib saat rilis: **(1)** admin menerbitkan info lomba dan siswa bisa mendaftar, **(2)** siswa memilih kelas untuk melihat blok yang berlaku dan mengecek tanggal lomba terhadap jadwal sekolah terbaru, **(3)** siswa bisa mengirim aspirasi lewat website.
- Sekolah memakai sistem blok. Satu blok biasanya sekitar sebulan; menurut penjelasan awal, UAS berlangsung pada minggu akhir blok. Ada blok praktik lab yang sulit ditinggalkan. Ini deskripsi pengguna, bukan bukti tanggal atau kebijakan resmi untuk tiap kelas. Hasil **tidak bentrok** bukan izin resmi dari sekolah.
- Waktu peluncuran fleksibel. Anggaran **nol biaya tambahan**. AI hanya untuk membantu pengembangan; produk tidak punya fitur AI. Pengecekan jadwal harus memakai data dan aturan yang dapat diperiksa.

## Bahan dan batasannya

- `JADWAL KBM GASAL 2627 SISTEM BLOK ALL.xlsx`: nama sheet yang sudah diketahui adalah `PETA BLOK SISTEM`, `BLOK MAPEL`, `BLOK PRAKTIK`, dan `BLOK 1` sampai `BLOK 5`. Isi, tanggal, serta cakupan kelas belum diverifikasi. Nama file menunjukkan semester gasal; jangan anggap mencakup satu tahun penuh.
- `Kalender Pendidikan TA 2026-2027.pdf`: isi belum terbaca dalam sesi sebelumnya. Jika salinan yang boleh dibagikan benar-benar dilampirkan dan bisa dibaca, sebutkan halaman atau bagian yang dijadikan rujukan. Jika tidak, tandai belum terverifikasi. Gunakan contoh fiktif untuk ilustrasi, bukan tanggal sekolah yang ditebak.
- Jangan meminta atau menyalin nama siswa, NISN, kontak pribadi, isi aspirasi nyata, atau kredensial. Jika bahan sekolah tidak boleh diunggah ke layanan riset, gunakan ringkasan yang sudah disetujui sekolah dan tidak memuat data pribadi. Gunakan sumber publik untuk membandingkan pola umum; aturan internal harus dikonfirmasi kepada pihak sekolah.

## Pertanyaan riset

1. **Info dan pendaftaran lomba.** Bandingkan beberapa portal lomba atau pola yang relevan untuk siswa Indonesia. Apa informasi minimum yang membantu siswa menilai lomba (misalnya penyelenggara, syarat, tenggat daftar, tanggal kegiatan, dan tautan resmi)? Kapan tautan ke pendaftaran resmi cukup, dan kapan KATALIS perlu mencatat minat atau pendaftaran internal? Bedakan tanggal kegiatan dari tenggat daftar, dan jelaskan cara menyampaikan status pendaftaran tanpa memberi kesan sudah diterima penyelenggara.
2. **Cek jadwal kelas.** Usulkan cara paling sederhana untuk menjawab “Apakah jadwal lomba bentrok untuk kelas saya?” Jelaskan bagaimana peta blok, jadwal kelas, kalender, dan revisi menyatu; siapa yang mengesahkan pembaruan; serta cara menampilkan versi atau tanggal pembaruan. Bandingkan input manual dan impor terkontrol dari Excel berdasarkan beban kerja dan risiko salah input. Jangan anggap “realtime” berarti sinkron otomatis: bandingkan cek langsung atas jadwal terakhir yang disahkan dengan sinkron otomatis, jika sumbernya memang mendukung.
3. **Bentrok dan izin.** Teliti pilihan status seperti **tidak bentrok**, **bentrok** (tampilkan alasan), dan **belum bisa dipastikan** untuk data hilang, kedaluwarsa, atau bertentangan. Bahas lomba beberapa hari, perubahan jadwal setelah siswa mendaftar, serta kelas berbeda pada tanggal yang sama. Bandingkan peringatan, pembatasan pendaftaran, dan peninjauan manual; jangan tetapkan kebijakan sebelum sekolah mengonfirmasi aturan ujian, lab, dan pengecualian. Nyatakan siapa yang berwenang memberi izin resmi sebagai pertanyaan untuk sekolah bila belum diketahui.
4. **Kanal aspirasi tepercaya.** Bandingkan aspirasi anonim dengan aspirasi yang identitasnya hanya terlihat oleh petugas yang diberi wewenang. Jelaskan trade-off untuk tindak lanjut, spam, dan privasi siswa. Usulkan data minimum, siapa yang boleh mengaksesnya, cara memberi kabar tindak lanjut tanpa membuka identitas, dan kebijakan penyimpanan/penghapusan yang perlu disetujui sekolah. Bedakan aspirasi biasa dari laporan sensitif atau mendesak: usulkan jalur ke guru atau petugas sekolah yang ditunjuk dan jangan mengandalkan pengurus siswa sebagai satu-satunya penangan. Jangan menjanjikan anonimitas bila mekanisme belum mendukungnya.
5. **Integrasi dan biaya.** Bandingkan cara KATALIS memakai data melalui bagian server Webpersama dengan opsi akses server terbatas di aplikasi anak, dengan tetap satu panel admin dan satu database. Bandingkan dari sisi kemudahan perawatan, batas akses, kebutuhan perubahan di Webpersama, pengujian terpisah dari data produksi, dan siapa yang menjalankan perubahan struktur database. Jangan merekomendasikan akses admin database dari browser. Jelaskan kapan layanan Webpersama yang sudah ada cukup; pisahkan biaya tambahan, batas kuota, dan hal yang belum bisa dinilai tanpa mengetahui layanan sekolah. Jangan menganggap domain atau paket gratis tertentu pasti tersedia.

## Hasil yang diminta

1. **Ringkasan keputusan:** rekomendasi awal untuk versi pertama, alasan, batasnya, dan alternatif sederhana. Ketiga fitur tetap wajib; prioritaskan kedalaman tiap fitur, bukan menghapusnya.
2. **Tabel pembanding:** solusi relevan, pola yang bisa ditiru, batasannya, dan sumber. Jangan mengarang angka pengguna, ulasan, harga, atau kebijakan sekolah. Monetisasi di luar cakupan kecuali diperlukan untuk menjelaskan biaya.
3. **Tiga alur utama:** admin menerbitkan lomba, siswa mengecek tanggal dan mendaftar, serta siswa mengirim aspirasi dan petugas menindaklanjutinya. Sertakan beberapa contoh uji dengan data fiktif, termasuk jadwal belum tersedia dan pembatasan akses aspirasi.
4. **Rencana bertahap tanpa biaya tambahan:** apa yang perlu diverifikasi, siapa yang harus ditanya (misalnya bagian kurikulum, pihak yang berwenang memberi izin, pembina Persama, dan pengelola Webpersama), serta urutan implementasi yang cocok untuk pemula. Jangan menjanjikan biaya nol sebelum batas layanan yang dipakai diperiksa.

## Sumber dan format

- Prioritaskan dokumen resmi yang bisa diperiksa: sumber sekolah untuk jadwal dan kebijakan, informasi penyelenggara untuk lomba, dan dokumentasi resmi penyedia layanan untuk batas teknis atau harga. Gunakan contoh publik dan pengalaman komunitas sebagai pelengkap, bukan bukti kebijakan sekolah. Cantumkan URL dan tanggal akses untuk klaim yang bergantung pada sumber daring. Untuk lampiran yang benar-benar diperiksa, sebutkan nama file dan halaman atau sheet relevan tanpa mencantumkan data pribadi.
- Pisahkan **fakta bersumber**, **konteks dari pengguna**, **rekomendasi**, dan **keputusan yang masih perlu dikonfirmasi**. Catat konflik antar sumber. Jika browsing atau lampiran tidak tersedia, sebutkan keterbatasannya; jangan mengarang kutipan, harga, tanggal, atau hasil pembacaan.
- Keluarkan hasil dalam Markdown terpisah bernama `research-KATALIS.md`, untuk disimpan di `docs/research-KATALIS.md`. Awali dengan `Research status:` dan pilih yang sesuai dengan pekerjaan aktual: `Researched with sources`, `Partial research`, atau `Not researched — unverified hypotheses`. Jika riset parsial, jelaskan bagian yang belum diperiksa.
- Akhiri dokumen hasil dengan Handoff Context berikut. Pertahankan keputusan pengguna, isi status aktual dan pertanyaan yang masih terbuka, dan jangan menaikkan rekomendasi menjadi keputusan yang sudah disahkan.

```markdown
## Handoff Context
<!-- Ringkasan untuk tahap PRD. Jangan hapus. -->
- Stage: research
- App name: KATALIS
- User level: A (vibe-coder)
- Target platform: web
- Budget: nol biaya tambahan
- Timeline: fleksibel
- AI in product scope: no; AI hanya untuk membantu pengembangan
- Research status: isi sesuai hasil dan keterbatasan aktual
- Constraints: aplikasi anak Webpersama; satu database dan satu panel admin Webpersama; pengelolaan oleh Persama; lindungi data siswa
- Decisions: info dan pendaftaran lomba, cek jadwal per kelas, dan kanal aspirasi wajib saat rilis; hasil cek bukan izin resmi sekolah
- Open questions: isi berdasarkan hal yang belum terjawab atau belum disetujui sekolah
- Source files: docs/research-request-KATALIS.md → docs/research-KATALIS.md
```

Setelah dokumen hasil, beri arahan singkat: simpan `research-KATALIS.md` beserta Handoff Context, lalu buka prompt lengkap `part2-prd-mvp.md` dan lampirkan **hasil riset**, bukan file permintaan ini.
