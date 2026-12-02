import type { Metadata } from 'next'
import { formatCalendarDate } from '../../lib/calendar-date'
import { competitions } from '../../lib/competitions'
import { requirePortalAccess } from '../../lib/student-portal'
import { listPublishedCompetitions } from '../../lib/webpersama-catalog'
import styles from '../site.module.css'

export const metadata: Metadata = { title: 'Katalog Lomba' }

export default async function CompetitionCatalogPage() {
  await requirePortalAccess('/lomba')
  const published = await listPublishedCompetitions()
  const examples = process.env.NODE_ENV === 'development' ? competitions : []
  const entries = [
    ...(published.kind === 'ready' ? published.entries.map(competition => ({
      competition,
      badge: published.source === 'fixture' ? 'Uji panel' : 'Webpersama',
      schoolRoute: competition.registrationMode === 'sekolah',
    })) : []),
    ...examples.map(competition => ({ competition, badge: 'Contoh', schoolRoute: false })),
  ]
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main}`}>
      <header className={styles.intro}>
        <h1>Katalog Lomba</h1>
        <p className={styles.lead}>Lihat tenggat dari daftar. Buka detail lomba untuk melihat tanggal wajib hadir.</p>
      </header>

      {published.kind === 'unavailable' && <p className={styles.catalogNote}>Lomba dari Webpersama belum bisa dimuat. Muat ulang untuk mencoba lagi.</p>}
      {entries.length === 0 && published.kind !== 'unavailable' && (
        <p className={styles.catalogNote}>Belum ada lomba yang terbit.</p>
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
                <a
                  className={styles.textLink}
                  href={`/lomba/${competition.slug}`}
                  aria-label={`Lihat detail: ${competition.title}`}
                >
                  Lihat detail
                  <svg className={styles.arrow} aria-hidden="true" viewBox="0 0 20 20" fill="none">
                    <path d="M4 10h11m-4-4 4 4-4 4" />
                  </svg>
                </a>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </main>
  )
}
