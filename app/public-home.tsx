import { DotPattern } from '@/components/ui/dot-pattern'
import { PublicHeroMotion } from './public-hero-motion'
import site from './site.module.css'
import styles from './public-home.module.css'

const steps = [
  {
    number: '01',
    title: 'Temukan lomba',
    description: 'Baca syarat, tahapan, tenggat, dan jalur pendaftaran.',
  },
  {
    number: '02',
    title: 'Cek jadwal kelas',
    description: 'Buka Kalender Kelas untuk melihat blok lab dan agenda. Untuk pengajuan lewat sekolah, cek bentrok tanggal lomba di formulir.',
  },
  {
    number: '03',
    title: 'Ikuti jalur pendaftaran',
    description: 'Ikuti arahan di detail lomba. Jika pengajuan lewat sekolah dibuka, kirim pengajuan dan lihat buktinya di Akun.',
  },
]

function Wordmark() {
  return (
    <p className={styles.wordmark}>
      <span className={styles.mark} aria-hidden="true" />
      KATALIS
    </p>
  )
}

export function PublicHome() {
  return (
    <div className={styles.page} data-public-home="">
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Wordmark />
        </div>
      </header>

      <main className={styles.container} id="konten" tabIndex={-1}>
        <div className={styles.hero}>
          <DotPattern className={styles.heroPattern} width={24} height={24} cr={1} glow={false} focusable="false" />
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Portal siswa · SMK SMAK Makassar</p>
            <PublicHeroMotion heading>
              <h1 className={styles.title}>Mau ikut lomba?<br /> Mulai dari KATALIS.</h1>
            </PublicHeroMotion>
            <PublicHeroMotion delay={0.08}>
              <p className={styles.lead}>
                Temukan lomba, cek jadwal kelas, dan pantau pengajuanmu. Kamu juga bisa menyampaikan aspirasi ke sekolah.
              </p>
            </PublicHeroMotion>
            <div className={styles.actions}>
              <a className={`${site.button} ${styles.primary}`} href="/akun">Masuk</a>
              <a className={`${site.button} ${styles.secondary}`} href="#cara-kerja">
                Lihat cara kerja
                <svg className={styles.chevron} aria-hidden="true" focusable="false" viewBox="0 0 10 6" fill="none">
                  <path d="m1 1 4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </div>

          <figure className={styles.figure}>
            <picture>
              <source media="(min-width: 64rem)" srcSet="/beranda/prestasi-1440.svg" width="536" height="326" />
              <source media="(min-width: 355px)" srcSet="/beranda/prestasi-390.svg" width="350" height="252" />
              <img className={styles.artwork} src="/beranda/prestasi-320.svg" width="288" height="252" alt="Siswa menulis di buku sambil membayangkan piala." />
            </picture>
            <figcaption>Langkah awal menuju prestasi.</figcaption>
          </figure>
        </div>

        <section className={styles.how} aria-labelledby="cara-kerja">
          <h2 id="cara-kerja" tabIndex={-1}>Cara kerja KATALIS</h2>
          <ol className={styles.steps} role="list">
            {steps.map(({ number, title, description }) => (
              <li className={styles.step} key={number}>
                <span className={styles.stepNumber} aria-hidden="true">{number}</span>
                <div className={styles.stepCopy}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className={styles.reminder}>
          <p>Sekolah tetap memutuskan izin ikut lomba, meski jadwal tidak bentrok. Bukti pengajuan bukan konfirmasi dari panitia.</p>
          <a className={styles.reminderLink} href="/akun">Masuk</a>
        </div>
      </main>

      <footer className={`${styles.container} ${styles.footer}`}>
        <Wordmark />
        <div className={styles.footerCredit}>
          <p><strong>SMK SMAK Makassar</strong></p>
          <p>Dikelola Persama</p>
        </div>
      </footer>
    </div>
  )
}
