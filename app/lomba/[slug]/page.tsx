import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { formatCalendarDate } from '../../../lib/calendar-date'
import { competitions } from '../../../lib/competitions'
import { blockSource, checkAttendance, getClassSchedule, isCalendarDate, scheduleUnavailableReason } from '../../../lib/school-schedule'
import { getPublishedCompetition } from '../../../lib/webpersama-catalog'
import { ClassScheduleForm } from '../../class-schedule-form'
import checkStyles from '../../school-schedule.module.css'
import styles from '../../site.module.css'

type CompetitionPageProps = PageProps<'/lomba/[slug]'>

const statusLabel = {
  conflict: 'Bentrok — blok lab',
  unknown: 'Belum bisa dipastikan',
  clear: 'Tidak bentrok menurut jadwal',
}

export function generateStaticParams() {
  return competitions.map(({ slug }) => ({ slug }))
}

async function getCompetition(params: CompetitionPageProps['params']) {
  const { slug } = await params
  const competition = competitions.find((entry) => entry.slug === slug)
  if (competition) return { kind: 'example', entry: competition } as const
  const published = await getPublishedCompetition(slug)
  if (published.kind === 'ready' || published.kind === 'unavailable') return published
  notFound()
}

export async function generateMetadata({ params }: CompetitionPageProps): Promise<Metadata> {
  const result = await getCompetition(params)
  if (result.kind === 'unavailable') return { title: 'Info lomba belum bisa dimuat' }
  return { title: result.entry.title, description: result.entry.summary }
}

export default async function CompetitionDetailPage({ params, searchParams }: CompetitionPageProps) {
  const [entry, query] = await Promise.all([getCompetition(params), searchParams])
  if (entry.kind === 'unavailable') {
    return (
      <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main} ${styles.intro}`}>
        <h1>Info lomba belum bisa dimuat</h1>
        <p className={styles.lead}>Muat ulang untuk mencoba lagi, atau kembali ke katalog.</p>
        <Link className={styles.textLink} href="/lomba">Kembali ke katalog</Link>
      </main>
    )
  }
  const competition = entry.entry
  const published = entry.kind === 'ready' ? entry.entry : null
  const schedule = getClassSchedule(query.kelas)
  const result = schedule ? checkAttendance(schedule, competition.attendanceStages) : undefined

  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main}`}>
      <article className={styles.detail}>
        <Link className={styles.textLink} href="/lomba">
          <svg className={styles.arrow} aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <path d="M16 10H5m4-4-4 4 4 4" />
          </svg>
          Kembali ke katalog
        </Link>

        <header className={styles.intro}>
          <div className={styles.tags}>
            <span className={styles.badge}>{published ? 'Uji panel' : 'Contoh'}</span>
            <span>{competition.category}</span>
          </div>
          <h1>{competition.title}</h1>
          <p className={styles.lead}>{competition.summary}</p>
          <p className={styles.demoNote}>{published ? 'Data fiktif dari panel uji Webpersama.' : 'Lomba fiktif untuk uji katalog. Pendaftaran tidak tersedia.'}</p>
        </header>

        <div className={styles.schedule}>
          <section>
            <h2>Tenggat pendaftaran</h2>
            <p className={styles.deadlineDate}>
              <time dateTime={competition.registrationDeadline}>{formatCalendarDate(competition.registrationDeadline)}</time>
            </p>
          </section>

          <section className={styles.attendance}>
            <h2>Tanggal wajib hadir</h2>
            <p>Jadwal tiap tahap bagi peserta yang mengikutinya.</p>
            <dl className={styles.stages}>
              {competition.attendanceStages.map((stage, index) => (
                <div key={index} className={styles.stage}>
                  <dt>{stage.name}</dt>
                  <dd>
                    {stage.date && isCalendarDate(stage.date)
                      ? <time dateTime={stage.date}>{formatCalendarDate(stage.date)}</time>
                      : 'Belum diumumkan'}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className={checkStyles.section} aria-labelledby="cek-jadwal">
          <h2 id="cek-jadwal" tabIndex={-1}>Cek bentrok jadwal</h2>
          {blockSource ? (
            <>
              <p className={checkStyles.note}>Pilih kelompokmu untuk mencocokkan tanggal wajib hadir dengan jadwal sekolah {blockSource.year}.</p>
              <ClassScheduleForm
                action={`/lomba/${competition.slug}#cek-jadwal`} group={schedule?.id}
                invalidGroup={query.kelas !== undefined && !schedule} label="Cek tanggal hadir"
              />
            </>
          ) : (
            <div className={checkStyles.notice}>
              <h3>{statusLabel.unknown}</h3>
              <p className={checkStyles.note}>{scheduleUnavailableReason}</p>
            </div>
          )}
          {schedule && result && (
            <>
              <div className={checkStyles.notice}>
                <p className={styles.kicker}>Hasil untuk {schedule.grade} {schedule.group}</p>
                <h3>{statusLabel[result.status]}</h3>
                {result.status === 'unknown' && (
                  <p className={checkStyles.note}>Cek alasan untuk setiap tanggal wajib hadir di bawah.</p>
                )}
                {result.status === 'clear' && <p className={checkStyles.note}>Bukan izin resmi sekolah.</p>}
              </div>
              <ol className={checkStyles.rows} role="list">
                {result.dates.map((day, index) => (
                  <li key={index} className={checkStyles.row}>
                    <div>
                      <p className={checkStyles.rowTitle}>{day.name}</p>
                      {day.date && isCalendarDate(day.date) && <time className={checkStyles.date} dateTime={day.date}>{formatCalendarDate(day.date)}</time>}
                    </div>
                    <div>
                      <p className={checkStyles.rowTitle}>{statusLabel[day.status]}</p>
                      <p className={checkStyles.note}>{day.reason}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link className={styles.textLink} href={`/kalender?kelas=${schedule.id}&semester=gasal#jadwal`}>Lihat kalender {schedule.grade} {schedule.group}</Link>
            </>
          )}
        </section>

        <section className={styles.about}>
          <h2>Tentang lomba</h2>
          <p>{competition.description}</p>
          {published && (
            <dl className={styles.competitionFacts}>
              <div><dt>Penyelenggara</dt><dd>{published.organizer}</dd></div>
              <div><dt>Syarat peserta</dt><dd>{published.requirements}</dd></div>
              <div><dt>Biaya</dt><dd>{published.fee || 'Belum diinformasikan'}</dd></div>
              <div><dt>Sumber</dt><dd><a className={styles.textLink} href={published.sourceUrl}>Lihat informasi penyelenggara</a></dd></div>
            </dl>
          )}
        </section>
        {published && (
          <section className={styles.about}>
            <h2>Pendaftaran</h2>
            {published.registrationMode === 'mandiri' && published.registrationUrl ? (
              <>
                <p>Simulasi tautan penyelenggara. Klik tidak mencatat pendaftaran di KATALIS.</p>
                <a className={styles.button} href={published.registrationUrl}>Buka pendaftaran resmi</a>
              </>
            ) : <p>Jalur lewat sekolah. Formulir pengajuan belum tersedia.</p>}
          </section>
        )}
      </article>
    </main>
  )
}
