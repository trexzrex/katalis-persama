import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { formatCalendarDate } from '../../lib/calendar-date'
import { competitions } from '../../lib/competitions'
import { listPublishedCompetitions } from '../../lib/webpersama-catalog'
import styles from '../site.module.css'

export const metadata: Metadata = { title: 'Katalog Lomba' }

export default async function CompetitionCatalogPage() {
  await connection()
  const published = await listPublishedCompetitions()
  const entries = [
    ...(published.kind === 'ready' ? published.entries.map(competition => ({
      competition,
      badge: published.source === 'fixture' ? 'Uji panel' : 'Webpersama',
      schoolRoute: competition.registrationMode === 'sekolah',
    })) : []),
    ...competitions.map(competition => ({ competition, badge: 'Contoh', schoolRoute: false })),
  ]
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main}`}>
      <header className={styles.intro}>
        <h1>Katalog Lomba</h1>
        <p className={styles.lead}>Lihat tenggat dari daftar. Buka detail lomba untuk melihat tanggal wajib hadir.</p>
      </header>

      {published.kind === 'unavailable' && <p className={styles.catalogNote}>Lomba dari Webpersama belum bisa dimuat. Muat ulang untuk mencoba lagi.</p>}
      {published.kind === 'ready' && published.source === 'production' && published.entries.length === 0 && (
        <p className={styles.catalogNote}>Belum ada lomba dari Webpersama di katalog. Kamu bisa mencoba cek jadwal di lomba contoh.</p>
      )}
      <ul className={styles.catalog} role="list">
        {entries.map(({ competition, badge, schoolRoute }) => (
          <li key={competition.slug}>
            <article className={styles.catalogEntry}>
              <div className={styles.entryInfo}>
                <div className={styles.tags}>
                  <span className={styles.badge}>{badge}</span>
                  <span>{competition.category}</span>
                  {schoolRoute && <span>Pendaftaran: Lewat sekolah</span>}
                </div>
                <h2>{competition.title}</h2>
                <p>{competition.summary}</p>
                {badge === 'Contoh' && (
                  <p className={styles.demoNote}>{competition.attendanceStages.length === 1
                    ? '1 tanggal wajib hadir. Kamu bisa membandingkan hasil antarkelompok.'
                    : '2 tanggal wajib hadir, lintas semester.'}</p>
                )}
              </div>
              <div className={styles.entryAction}>
                <dl>
                  <dt className={styles.dateLabel}>Tenggat pendaftaran</dt>
                  <dd><time dateTime={competition.registrationDeadline}>{formatCalendarDate(competition.registrationDeadline)}</time></dd>
                </dl>
                <Link
                  className={styles.textLink}
                  href={`/lomba/${competition.slug}`}
                  aria-label={`Lihat detail: ${competition.title}`}
                >
                  Lihat detail
                  <svg className={styles.arrow} aria-hidden="true" viewBox="0 0 20 20" fill="none">
                    <path d="M4 10h11m-4-4 4 4-4 4" />
                  </svg>
                </Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </main>
  )
}
