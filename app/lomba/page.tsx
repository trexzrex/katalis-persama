import type { Metadata } from 'next'
import { isUpcomingApplicationDeadline, registrationConfig, registrationPath } from '../../lib/competition-registration'
import { competitions } from '../../lib/competitions'
import { requirePortalAccess } from '../../lib/student-portal'
import { listPublishedCompetitions } from '../../lib/webpersama-catalog'
import { PortalIcon } from '../portal-icons'
import styles from './lomba.module.css'

export const metadata: Metadata = { title: 'Katalog Lomba' }

const crystalSlug = 'crystal-oktan-itb-2027'
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const shortSchoolDeadline = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
})

export default async function CompetitionCatalogPage() {
  await requirePortalAccess('/lomba')
  const published = await listPublishedCompetitions()
  const examples = process.env.NODE_ENV === 'development' ? competitions : []
  const canRegister = registrationConfig()
  const entries = [
    ...(published.kind === 'ready' ? published.entries.map(competition => {
      const fixture = published.source === 'fixture'
      const deadline = competition.applicationDeadline
      const upcoming = isUpcomingApplicationDeadline(deadline)
      const hasUpcomingDeadline = !fixture && canRegister && registrationPath(competition.slug) && upcoming
      let state = 'neutral'
      let status = 'Belum dibuka'
      if (fixture) {
        state = 'demo'
        status = 'Simulasi'
      } else if (hasUpcomingDeadline) {
        status = 'Cek status pengajuan'
      } else if (deadline && !upcoming) {
        state = 'closed'
        status = 'Pengajuan ditutup'
      } else {
        state = 'pending'
      }
      return { competition, status, state, deadline }
    }) : []),
    ...examples.map(competition => ({
      competition, status: 'Contoh', state: 'demo', deadline: null,
    })),
  ]
  return (
    <main id="konten" tabIndex={-1} className={styles.page}>
      <header className={styles.intro}>
        <h1>Katalog Lomba</h1>
        <p>Lihat lomba, tenggat, dan status pengajuan lewat sekolah.</p>
      </header>

      {published.kind === 'unavailable' && (
        <section className={styles.message}>
          <h2>Katalog lomba belum bisa dimuat</h2>
          <p>Lomba dari Webpersama belum bisa dimuat. Muat ulang untuk mencoba lagi.</p>
          <a className={styles.textLink} href="/lomba">Muat ulang</a>
        </section>
      )}
      {entries.length === 0 && published.kind !== 'unavailable' && (
        <section className={styles.message}>
          <h2>Belum ada lomba yang terbit</h2>
          <p>Cek kembali nanti untuk melihat lomba yang baru terbit.</p>
        </section>
      )}
      {process.env.NODE_ENV === 'development' && entries.length > 0 && (
        <p className={styles.eyebrow}>{published.kind === 'ready' && published.source === 'fixture' ? 'Uji panel' : 'Data contoh'} · Bukan pendaftaran nyata.</p>
      )}
      {entries.length > 0 && <ul className={styles.catalog} role="list">
        {entries.map(({ competition, status, state, deadline }) => (
          <li key={competition.slug}>
            <article className={styles.card}>
              <div className={styles.media} data-media={competition.slug === crystalSlug ? 'photo' : undefined} aria-hidden="true">
                {fallbackIcon}
              </div>
              <div className={styles.cardBody}>
                <div className={styles.cardMeta}>
                  <span className={styles.badge} data-state={state}>{status}</span>
                  <span className={styles.mediaLabel}>{competition.slug === crystalSlug ? 'Foto ilustrasi' : 'Tanpa gambar'}</span>
                </div>
                 <div className={styles.cardTitle}>
                   <h2>{competition.title}</h2>
                   <p className={styles.cardRoute}>Lewat sekolah</p>
                 </div>
                <dl className={styles.cardDates}>
                  <div data-priority="true">
                    <dt>Tenggat sekolah</dt>
                    <dd>{deadline
                      ? <time dateTime={`${deadline}:00+08:00`}>{shortSchoolDeadline.format(new Date(`${deadline}:00+08:00`))} WITA</time>
                      : 'Belum diumumkan'}</dd>
                  </div>
                  <div>
                    <dt>Tenggat penyelenggara</dt>
                    <dd><time dateTime={competition.registrationDeadline}>{shortDate.format(new Date(competition.registrationDeadline))}</time></dd>
                  </div>
                </dl>
                <a
                  className={`${styles.textLink} ${styles.cardLink}`}
                  href={`/lomba/${competition.slug}`}
                  aria-label={`Lihat detail: ${competition.title}`}
                >
                  Lihat detail
                   <PortalIcon name="arrow" className={styles.arrow} />
                </a>
              </div>
            </article>
          </li>
        ))}
      </ul>}
      {entries.some(({ competition }) => competition.slug === crystalSlug) && (
        <p className={styles.eyebrow}>
          Ilustrasi CRYSTAL: <a href="https://commons.wikimedia.org/wiki/File:Fluorite-282542.jpg">Rob Lavinsky, iRocks.com</a>
          {' · '}<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · dipotong ke 16:9.
        </p>
      )}
    </main>
  )
}

const fallbackIcon = (
  <span className={styles.mediaIcon}>
    <svg viewBox="0 0 28 24" width="28" height="24" fill="none">
      <rect x="1" y="2" width="26" height="20" rx="2" />
      <path d="m2 20 8-8 5 5 4-4 7 7M20 8h.01" />
    </svg>
  </span>
)
