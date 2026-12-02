import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { formatCalendarDate } from '../../../lib/calendar-date'
import { formatApplicationDeadline, isUpcomingApplicationDeadline, registrationConfig, registrationPath, scheduleResultLabel as statusLabel } from '../../../lib/competition-registration'
import { competitions } from '../../../lib/competitions'
import { APPLICATION_RESULT, APPLICATION_SLUG, applicationConfig } from '../../../lib/school-application'
import { blockAt, blockSource, checkAttendance, getClassSchedule, isCalendarDate, scheduleUnavailableReason, semesterForDate, type Semester } from '../../../lib/school-schedule'
import { requirePortalAccess } from '../../../lib/student-portal'
import { getPublishedCompetition } from '../../../lib/webpersama-catalog'
import { ClassScheduleForm } from '../../class-schedule-form'
import checkStyles from '../../school-schedule.module.css'
import styles from '../../site.module.css'

type CompetitionPageProps = PageProps<'/lomba/[slug]'>

async function getCompetition(params: CompetitionPageProps['params']) {
  const { slug } = await params
  await requirePortalAccess(`/lomba/${slug}`)
  const competition = process.env.NODE_ENV === 'development' && competitions.find((entry) => entry.slug === slug)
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
        <a className={styles.textLink} href="/lomba">Kembali ke katalog</a>
      </main>
    )
  }
  const competition = entry.entry
  const published = entry.kind === 'ready' ? entry.entry : null
  const fixture = entry.kind === 'ready' && entry.source === 'fixture'
  const application = fixture && competition.slug === APPLICATION_SLUG && published?.registrationMode === 'sekolah' && applicationConfig()
  const deadline = !fixture && isUpcomingApplicationDeadline(published?.applicationDeadline) ? published.applicationDeadline : null
  const registration = !fixture && published?.registrationMode === 'sekolah' && registrationConfig()
    ? registrationPath(competition.slug) : null
  const schedule = getClassSchedule(query.kelas)
  const result = schedule ? checkAttendance(schedule, competition.attendanceStages) : undefined
  const groupName = schedule ? `${schedule.grade} ${schedule.group}` : undefined
  const invalidGroup = Boolean(query.kelas) && !schedule
  const semesterDates = new Map<Semester, string>()
  for (const { date } of result?.dates ?? []) {
    if (!date || !isCalendarDate(date)) continue
    const semester = semesterForDate(date)
    if (semester && !semesterDates.has(semester)) semesterDates.set(semester, date)
  }
  const conflicts = result?.dates.filter(day => day.status === 'conflict').length ?? 0
  const uncertain = result?.dates.filter(day => day.status === 'unknown').length ?? 0

  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main}`}>
      <article className={styles.detail}>
        <a className={styles.textLink} href="/lomba">
          <svg className={styles.arrow} aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <path d="M16 10H5m4-4-4 4 4 4" />
          </svg>
          Kembali ke katalog
        </a>

        <header className={styles.intro}>
          <div className={styles.tags}>
            <span className={styles.badge}>{published ? (fixture ? 'Uji panel' : 'Webpersama') : 'Contoh'}</span>
            <span>{competition.category}</span>
          </div>
          <h1>{competition.title}</h1>
          {!published && <p className={styles.demoNote}>Lomba contoh. Pendaftaran tidak tersedia.</p>}
          {fixture && <p className={styles.demoNote}>Data fiktif dari panel uji Webpersama.</p>}
          {published?.registrationMode === 'sekolah' && !application && (
            <p className={styles.demoNote}><strong>Pendaftaran lewat sekolah.</strong>{!deadline && ' Pengajuan belum dibuka.'}</p>
          )}
        </header>

        <div className={styles.schedule}>
          <section>
            <h2>{published?.registrationMode === 'sekolah' ? 'Tenggat pendaftaran penyelenggara' : 'Tenggat pendaftaran'}</h2>
            <p className={styles.deadlineDate}>
              <time dateTime={competition.registrationDeadline}>{formatCalendarDate(competition.registrationDeadline)}</time>
            </p>
          </section>

          <section className={styles.attendance}>
            <h2>Tanggal wajib hadir</h2>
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

        {registration && (
          <section className={checkStyles.section} aria-labelledby="judul-pendaftaran-sekolah">
            <h2 id="judul-pendaftaran-sekolah">Pengajuan lewat sekolah</h2>
            {deadline ? (
              <>
                <p>Tenggat sekolah: <strong><time dateTime={`${deadline}:00+08:00`}>{formatApplicationDeadline(deadline)}</time></strong></p>
                <p>Masuk dengan akun siswa. Siapkan nama dan kelompok kelas.</p>
                <a className={styles.button} href={registration}>Ajukan lewat sekolah</a>
              </>
            ) : <a className={styles.textLink} href={registration}>Lihat pengajuan yang sudah dikirim</a>}
          </section>
        )}

        {application ? (
          <section className={checkStyles.section} aria-labelledby="judul-pengajuan">
            <h2 id="judul-pengajuan">Pengajuan lewat sekolah</h2>
            <p>Pakai akun uji. KATALIS mencatat pengajuan dan mengecek tanggal wajib hadir dengan jadwal fiktif.</p>
            <a className={styles.button} href={APPLICATION_RESULT}>Ajukan lewat sekolah</a>
          </section>
        ) : <section className={checkStyles.section} aria-labelledby="judul-cek">
          <h2 id="judul-cek"><span id={blockSource && !invalidGroup ? 'cek-jadwal' : undefined} tabIndex={blockSource && !invalidGroup ? -1 : undefined}>Cek bentrok jadwal</span></h2>
          {blockSource ? (
            <>
              <p id="panduan-pilihan" className={checkStyles.note}>
                Hanya tanggal wajib hadir yang dicek. Tekan Cek bentrok untuk hasil baru.
              </p>
              {invalidGroup && (
                <p id="cek-jadwal" tabIndex={-1} className={checkStyles.error}>
                  <span id="hasil-cek" tabIndex={-1}>Kelompok tidak ditemukan. Pilih dari daftar.</span>
                </p>
              )}
              <ClassScheduleForm
                action={`/lomba/${competition.slug}#hasil-cek`} group={schedule?.id}
                errorId={invalidGroup ? 'hasil-cek' : undefined} label="Cek bentrok"
              />
              {!result && !invalidGroup && <p id="hasil-cek" tabIndex={-1} className={checkStyles.note}>Pilih kelompok untuk melihat hasil cek.</p>}
            </>
          ) : (
            <div id="cek-jadwal" tabIndex={-1} className={checkStyles.notice}>
              <h3 id="hasil-cek" tabIndex={-1}>{statusLabel.unknown}</h3>
              <p className={checkStyles.note}>{scheduleUnavailableReason}</p>
            </div>
          )}
          {schedule && groupName && result && (
            <>
              <div className={checkStyles.notice} data-status={result.status}>
                <h3 id="hasil-cek" tabIndex={-1}>Hasil cek terakhir · {groupName}</h3>
                <p className={checkStyles.rowTitle}>{statusLabel[result.status]}</p>
                <p className={checkStyles.note}>{competition.title}{!published && ' · Contoh, pendaftaran tidak tersedia'}</p>
                {conflicts > 0 && uncertain > 0 && (
                  <p>{conflicts} tanggal bentrok; {uncertain} tanggal belum bisa dipastikan.</p>
                )}
                {result.status === 'clear' && <p className={checkStyles.note}>Bukan izin resmi sekolah.</p>}
              </div>
              <ol className={checkStyles.rows} role="list">
                {result.dates.map((day, index) => {
                  const semester = day.date && isCalendarDate(day.date) ? semesterForDate(day.date) : undefined
                  return (
                    <li key={index} className={checkStyles.row}>
                      <div>
                        <p className={checkStyles.rowTitle}>{day.name}</p>
                        {day.date && isCalendarDate(day.date) && <time className={checkStyles.date} dateTime={day.date}>{formatCalendarDate(day.date)}</time>}
                      </div>
                      <div>
                        <p className={checkStyles.rowTitle}>{statusLabel[day.status]}</p>
                        <p className={checkStyles.note}>{day.reason}</p>
                        {semester === 'gasal' && blockSource && day.date && blockAt(schedule, day.date) && (
                          <p className={checkStyles.source}>Peta blok Gasal · edisi {blockSource.version}</p>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
              <div className={checkStyles.actions}>
                <a className={styles.textLink} href="#cek-jadwal">Ubah kelompok</a>
                {[...semesterDates].map(([semester, date]) => (
                  <a key={semester} className={styles.textLink} href={`/kalender?kelas=${schedule.id}&semester=${semester}&tanggal=${date}#jadwal`}>
                    Kalender {semester === 'gasal' ? 'Gasal' : 'Genap'} · {groupName}
                  </a>
                ))}
              </div>
            </>
          )}
        </section>}

        <section className={styles.about}>
          <h2>Tentang lomba</h2>
          <p>{competition.summary}</p>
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
        {published?.registrationMode === 'mandiri' && published.registrationUrl && (
          <section className={styles.about}>
            <h2>Pendaftaran</h2>
            <p>{fixture
              ? 'Simulasi tautan penyelenggara. Klik tidak mencatat pendaftaran di KATALIS.'
              : 'Daftar di situs penyelenggara. Membuka tautan tidak berarti kamu sudah terdaftar.'}</p>
            <a className={styles.button} href={published.registrationUrl}>{fixture ? 'Buka tautan simulasi' : 'Buka pendaftaran resmi'}</a>
          </section>
        )}
      </article>
    </main>
  )
}
