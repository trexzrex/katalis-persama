import Link from 'next/link'
import styles from './site.module.css'

export default function NotFoundPage() {
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main}`}>
      <div className={styles.intro}>
        <h1>Halaman tidak ditemukan</h1>
        <p className={styles.lead}>Lihat lomba yang tersedia di katalog.</p>
        <Link className={styles.button} href="/lomba">Kembali ke katalog</Link>
      </div>
    </main>
  )
}
