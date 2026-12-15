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
  ['trophy', 'Pilih lomba', 'Buka detail lomba. Periksa syarat peserta, tahapan, dan batas waktu pengajuan lewat sekolah.'],
  ['calendar', 'Cek bentrok', 'Di formulir pengajuan, cek semua tanggal wajib hadir. Meski jadwal tidak bentrok, izin tetap ditentukan sekolah.'],
  ['arrow', 'Kirim pengajuan', 'Lengkapi formulir dan periksa kembali datamu sebelum mengirim pengajuan ke sekolah.'],
  ['account', 'Pantau di Akun', 'Buka Akun untuk melihat bukti pengajuan dan keputusan sekolah. Bukti pengajuan bukan konfirmasi dari panitia.'],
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
        </nav>
        <a href="/akun">Masuk <PortalIcon name="arrow" /></a>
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
              {'Cara mengajukan lomba lewat sekolah'.split(' ').map(word => <span key={word} data-word="">{word} </span>)}
            </h2>
            <div className={styles.steps}>
              {steps.map(([icon, title, text], index) => (
                <details key={icon} name="pengajuan" open={index === 0}>
                  <summary><span aria-hidden="true">0{index + 1}</span>{title}</summary>
                  <div className={styles.panel}>
                    <PortalIcon name={icon} />
                    <p>{text}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section className={styles.end}>
          <h2>Siap ikut lomba?</h2>
          <SignIn />
        </section>
      </main>
      <footer className={`${styles.wrap} ${styles.footer}`}>
        <Wordmark />
        <div><p><strong>SMK SMAK Makassar</strong></p><p>Dikelola Persama</p></div>
      </footer>
    </div>
  )
}
