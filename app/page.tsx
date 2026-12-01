import type { Metadata } from 'next'
import Link from 'next/link'
import styles from './site.module.css'

export const metadata: Metadata = { title: 'Beranda' }

export default function HomePage() {
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main} ${styles.homeMain}`}>
      <header className={styles.hero}>
        <h1>Temukan lomba.<br />Catat jadwalnya.</h1>
        <p className={styles.lead}>
          Lihat tenggat lomba dan cek apakah tanggal wajib hadir bentrok dengan jadwal kelompokmu.
        </p>
        <Link className={styles.button} href="/lomba">
          Lihat Lomba
          <svg className={styles.arrow} aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <path d="M4 10h11m-4-4 4 4-4 4" />
          </svg>
        </Link>
      </header>
    </main>
  )
}
