import Image from 'next/image'
import { PortalIcon } from './portal-icons'
import { Marquee, PublicHeroMotion } from './public-hero-motion'
import styles from './public-landing.module.css'

const services = [
  ['trophy', 'Lomba', 'Baca syarat dan tenggat pendaftaran. Ajukan keikutsertaan lewat sekolah, lalu pantau keputusan di Akun.'],
  ['calendar', 'Kalender kelas', 'Lihat blok lab dan agenda sekolah. Cek apakah tanggal wajib hadir di lomba bentrok dengan jadwal kelasmu.'],
  ['aspirasi', 'Aspirasi siswa', 'Kirim saran dengan atau tanpa nama. Hanya petugas sekolah yang ditunjuk yang bisa membaca isinya.'],
] as const

const steps = [
  ['lomba', 'Pilih lomba', 'Periksa syarat, tahapan, dan tenggat sekolah. Tenggat panitia bisa berbeda.'],
  ['jadwal', 'Cek jadwal kelas', 'Pilih kelompok kelas. Cek apakah tanggal wajib hadir bentrok dengan blok lab.'],
  ['pengajuan', 'Kirim pengajuan', 'Pastikan nama dari daftar sekolah dan kelompok kelasmu sudah benar sebelum mengirim.'],
  ['keputusan', 'Pantau di Akun', 'Buka bukti pengajuan dan lihat apakah sekolah sudah menyetujui pengajuanmu.'],
] as const

const questions = [
  ['Kalau jadwal bentrok, masih bisa mengajukan?', 'Bisa. Selesaikan cek jadwal dulu. Sekolah yang menentukan izin, termasuk saat hasil cek belum pasti.'],
  ['Apakah bukti pengajuan berarti sudah terdaftar?', 'Bukti mencatat pengajuanmu ke sekolah. Meski sekolah sudah menyetujui, konfirmasi pendaftaran tetap dari panitia lomba.'],
  ['Bisa kirim aspirasi tanpa nama?', 'Bisa. Pilih Tanpa nama. Petugas tidak melihat namamu, tetapi pesan tetap terhubung ke akunmu di sistem. Hindari menulis identitas di dalam pesan.'],
] as const

function Wordmark() {
  return <p className={styles.brand}>KATALIS</p>
}

function SignIn() {
  return <a className={styles.primary} href="/akun">Masuk ke KATALIS <PortalIcon name="arrow" /></a>
}

export function PublicHome() {
  return (
    <div className={styles.page} data-public-home="">
      <PublicHeroMotion />
      <header className={`${styles.wrap} ${styles.header}`}>
        <Wordmark />
        <nav aria-label="Beranda publik">
          <a href="#layanan">Layanan</a>
          <a href="#cara-kerja">Cara kerja</a>
          <a href="https://persama.my.id">PERSAMA ↗</a>
        </nav>
        <a href="/akun">MASUK <PortalIcon name="arrow" /></a>
      </header>
      <main id="konten" tabIndex={-1}>
        <div className={styles.hero}>
          <div className={styles.wrap}>
            <p className={styles.school}>Portal siswa SMK SMAK Makassar</p>
            <h1><span data-intro="">Temukan lomba.</span> <span data-intro="">Suarakan idemu.</span></h1>
            <p className={styles.lead} data-intro="">Cek jadwal kelas, ajukan lomba lewat sekolah, dan kirim aspirasi dari satu tempat.</p>
            <div className={styles.actions}>
              <SignIn />
              <a href="#cara-kerja">Lihat cara kerja <PortalIcon name="chevronRight" /></a>
            </div>
          </div>
          <div className={styles.scene} data-scene="">
            <Image src="/beranda/prestasi-1440.svg" width={536} height={326} unoptimized loading="eager" alt="Siswa menulis di buku sambil membayangkan piala." />
          </div>
        </div>
        <Marquee />
        <section className={`${styles.wrap} ${styles.services}`} aria-labelledby="layanan">
          <h2 id="layanan" tabIndex={-1}>Layanan <span className={styles.inline} aria-hidden="true" /> KATALIS</h2>
          <div className={styles.grid}>
            {services.map(([icon, title, text]) => (
              <article key={icon} data-service="">
                <PortalIcon name={icon} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.guide} aria-labelledby="cara-kerja">
          <div className={styles.wrap}>
            <h2 id="cara-kerja" tabIndex={-1}>
              {'Dari memilih lomba hingga keputusan sekolah'.split(' ').map(word => <span key={word} data-word="">{word} </span>)}
            </h2>
            <ol className={styles.steps}>
              {steps.map(([image, title, text], index) => (
                <li key={image}>
                  <Image src={`/beranda/${image}.png`} width={270} height={224} unoptimized alt="" />
                  <span aria-hidden="true">{index + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className={`${styles.wrap} ${styles.faq}`} aria-labelledby="pertanyaan">
          <h2 id="pertanyaan">Sebelum kamu masuk</h2>
          <div>
            {questions.map(([title, text]) => (
              <details key={title}>
                <summary>{title}</summary>
                <p>{text}</p>
              </details>
            ))}
          </div>
        </section>
        <section className={styles.end}>
          <h2>Siap ikut lomba?</h2>
          <SignIn />
        </section>
      </main>
      <footer className={`${styles.wrap} ${styles.footer}`}>
        <Wordmark />
        <div><p><strong>SMK SMAK Makassar</strong></p><a href="https://persama.my.id">Dikelola PERSAMA ↗</a></div>
      </footer>
    </div>
  )
}
