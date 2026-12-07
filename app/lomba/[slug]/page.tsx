import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { formatCalendarDate } from '../../../lib/calendar-date'
import { formatApplicationDeadline, isUpcomingApplicationDeadline, registrationConfig, registrationPath, requestRegistration, scheduleResultLabel as statusLabel } from '../../../lib/competition-registration'
import { competitions } from '../../../lib/competitions'
import { APPLICATION_RESULT, APPLICATION_SLUG, applicationConfig } from '../../../lib/school-application'
import { blockAt, blockSource, checkAttendance, classGroups, getClassSchedule, isCalendarDate, scheduleUnavailableReason, semesterForDate, type Semester } from '../../../lib/school-schedule'
import { isSession, studentCookie } from '../../../lib/student-auth'
import { requirePortalAccess } from '../../../lib/student-portal'
import { getPublishedCompetition } from '../../../lib/webpersama-catalog'
import { ClassScheduleForm } from '../../class-schedule-form'
import { PortalIcon } from '../../portal-icons'
import styles from '../lomba.module.css'

type CompetitionPageProps = PageProps<'/lomba/[slug]'>
const conditionalSuffix = /\s*[·,–—(-]?\s*\b(?:wajib\s+)?jika\s+lolos\b\)?\s*$/iu
const conditionalPrefix = /^\s*(?:wajib\s+)?jika\s+lolos\s*[:·,–—-]\s*/iu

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
  const { slug } = await params
  const schedule = getClassSchedule(query.kelas)
  if (entry.kind === 'unavailable') {
    const retryQuery = schedule ? `?${new URLSearchParams({ kelas: schedule.id })}` : ''
    return (
      <main id="konten" tabIndex={-1} className={`${styles.page} ${styles.detail}`}>
        <div className={styles.message}>
          <h1>Info lomba belum bisa dimuat</h1>
          <p>Muat ulang untuk mencoba lagi, atau kembali ke katalog.</p>
          <div className={styles.actions}>
            <a className={styles.textLink} href={`/lomba/${slug}${retryQuery}`}>Muat ulang</a>
            <a className={styles.textLink} href="/lomba">Kembali ke katalog</a>
          </div>
        </div>
      </main>
    )
  }
  const competition = entry.entry
  const published = entry.kind === 'ready' ? entry.entry : null
  const fixture = entry.kind === 'ready' && entry.source === 'fixture'
  const schoolRoute = published?.registrationMode === 'sekolah'
  const application = fixture && competition.slug === APPLICATION_SLUG && schoolRoute && applicationConfig()
  const deadline = published?.applicationDeadline
  const upcoming = isUpcomingApplicationDeadline(deadline)
  const closed = !fixture && Boolean(deadline) && !upcoming
  const registrationSettings = !fixture && schoolRoute ? registrationConfig() : null
  const registration = registrationSettings ? registrationPath(competition.slug) : null
  const registrationHref = schedule && registration
    ? `${registration}?${new URLSearchParams({ kelas: schedule.id })}` : registration
  const session = registrationSettings && registration ? (await cookies()).get(studentCookie(registrationSettings).name)?.value : undefined
  const intake = registrationSettings && isSession(session)
    ? await requestRegistration(registrationSettings, { action: 'status', slug, session }) : null
  const receiptHref = intake?.status === 'received' ? registration : null
  const intakeOpen = upcoming && intake?.status === 'open' && intake.deadline === deadline
  const canApply = intakeOpen && classGroups.length > 0
  const intakeUnavailable = intake?.status === 'unavailable' || (intake?.status === 'open' && !intakeOpen)
  let intakeNotice = 'Pengajuan belum dibuka'
  if (intakeUnavailable) intakeNotice = 'Status pengajuan belum bisa diperiksa'
  else if (intake?.status === 'closed') intakeNotice = 'Sekolah tidak sedang menerima pengajuan'
  else if (intake?.status === 'name-missing') intakeNotice = 'Nama belum tercatat di akun ini'
  else if (intakeOpen && !canApply) intakeNotice = 'Kelompok kelas belum tersedia'
  const result = schedule ? checkAttendance(schedule, competition.attendanceStages) : undefined
  const groupName = schedule ? `${schedule.grade} ${schedule.group}` : undefined
  const invalidGroup = query.kelas !== undefined && !schedule
  // The catalog supplies stage names, not a conditional-attendance flag.
  const stages = competition.attendanceStages.map((stage, index) => {
    const name = stage.name.replace(conditionalPrefix, '').replace(conditionalSuffix, '').trim()
    const conditional = name !== stage.name.trim() || (entry.kind === 'example' && competition.slug === 'tantangan-inovasi-kimia' && index === 1)
    return { ...stage, name: conditional ? name || stage.name : stage.name, conditional, index }
  })
  const semesterDates = new Map<Semester, string>()
  for (const { date } of result?.dates ?? []) {
    if (!date || !isCalendarDate(date)) continue
    const semester = semesterForDate(date)
    if (semester && !semesterDates.has(semester)) semesterDates.set(semester, date)
  }
  const conflicts = result?.dates.filter(day => day.status === 'conflict').length ?? 0
  const uncertain = result?.dates.filter(day => day.status === 'unknown').length ?? 0

  return (
    <main id="konten" tabIndex={-1} className={`${styles.page} ${styles.detail}`}>
      <article className={styles.detailArticle}>
        <a className={`${styles.textLink} ${styles.back}`} href="/lomba">
           <PortalIcon name="back" className={styles.arrow} />
          Kembali ke katalog
        </a>

        <header className={styles.intro}>
          <h1>{competition.title}</h1>
          <p className={styles.eyebrow}>
            {schoolRoute ? 'Pendaftaran lewat sekolah' : published ? 'Daftar mandiri' : 'Lomba contoh · Jalur belum diumumkan'}
            {fixture && ' · Simulasi, bukan pengajuan nyata'}
          </p>
        </header>

        <div className={styles.detailLayout} data-school={schoolRoute || undefined}>
        {schoolRoute && (
          <section className={styles.cutoff} aria-label="Status pendaftaran" data-closed={closed || undefined}>
            <h2 className={styles.cutoffHeading}>Status pendaftaran</h2>
            <div className={styles.sectionContent}>
              {closed && deadline ? (
                <>
                  <p className={styles.deadlineLabel}>Pengajuan ditutup</p>
                  <p className={styles.registrationNote}>Tenggat sekolah: <time dateTime={`${deadline}:00+08:00`}>{formatApplicationDeadline(deadline)}</time></p>
                </>
              ) : (
                <>
                  {!application && !canApply && !receiptHref && <p className={styles.badge} data-state="pending">{intakeNotice}</p>}
                  <p className={styles.deadlineLabel}>Tenggat sekolah</p>
                  <p className={styles.deadlineDate}>{deadline
                    ? <time dateTime={`${deadline}:00+08:00`}>{formatApplicationDeadline(deadline)}</time>
                    : 'Belum diumumkan'}</p>
                  <p className={styles.registrationNote}>{application
                    ? 'Pakai akun uji. KATALIS mencatat pengajuan dan mengecek tanggal wajib hadir dengan jadwal fiktif.'
                    : intake?.status === 'name-missing' ? 'Hubungi sekolah untuk memperbarui catatan namamu.'
                      : 'Persetujuan sekolah belum berarti terdaftar di panitia.'}</p>
                </>
              )}
            </div>
            {application ? <a className={styles.primary} href={APPLICATION_RESULT}>Ajukan lewat sekolah</a>
              : registrationHref && canApply ? <a className={styles.primary} href={registrationHref}>Daftar</a>
               : receiptHref && <a className={styles.textLink} href={receiptHref}>Lihat pengajuan di Akun</a>}
          </section>
        )}

        <div className={styles.detailContent}>
        <section className={styles.sectionContent}>
           <h2 className={styles.timelineHeading}>Tahapan lomba</h2>
          <dl className={styles.timeline} aria-label="Tanggal wajib hadir">
            {stages.map(stage => {
              const date = stage.date && isCalendarDate(stage.date) ? stage.date : null
              return (
                <div key={stage.index} className={styles.timelineRow} data-undated={!date || undefined}>
                  <dt>{stage.name}</dt>
                  <dd>
                    {date ? <time dateTime={date}>{formatCalendarDate(date)}</time> : 'Tanggal belum diumumkan'}
                    {stage.conditional && ' · Wajib jika lolos'}
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>

        <div className={styles.requirements}>
          <details className={styles.disclosure}>
            <summary>Syarat</summary>
            <div className={styles.sectionContent}>
              <p>{competition.summary}</p>
              {competition.description !== competition.summary && <p>{competition.description}</p>}
              <dl className={styles.facts}>
                {published && <div><dt>Penyelenggara</dt><dd>{published.organizer}</dd></div>}
                <div><dt>Syarat peserta</dt><dd>{published?.requirements.trim() || 'Belum diinformasikan'}</dd></div>
                {published?.fee?.trim() && <div><dt>Biaya</dt><dd>{published.fee}</dd></div>}
              </dl>
            </div>
          </details>
          <section className={styles.organizer}>
            <h2>Tenggat pendaftaran penyelenggara</h2>
            <div>
              <p><time dateTime={competition.registrationDeadline}>{formatCalendarDate(competition.registrationDeadline)}</time></p>
              {published?.sourceUrl
                ? <a className={styles.textLink} href={published.sourceUrl}>Lihat informasi penyelenggara</a>
                : <p className={styles.eyebrow}>Sumber resmi belum tersedia.</p>}
            </div>
          </section>
        </div>

        {!application && <details className={styles.disclosure} open={query.kelas !== undefined}>
          <summary id="cek-jadwal">Cek bentrok jadwal (opsional)</summary>
          <div className={styles.checkContent}>
            {blockSource ? (
              <>
                <p id="panduan-pilihan">
                  Hanya tanggal wajib hadir yang dicek. Tekan Cek bentrok untuk hasil baru.
                </p>
                {invalidGroup && (
                  <p id="hasil-cek" tabIndex={-1} className={styles.error}>
                    Kelompok tidak ditemukan. Pilih dari daftar.
                  </p>
                )}
                <ClassScheduleForm
                  action={`/lomba/${competition.slug}#hasil-cek`} group={schedule?.id}
                  errorId={invalidGroup ? 'hasil-cek' : undefined} label="Cek bentrok"
                />
                {!result && !invalidGroup && <p id="hasil-cek" tabIndex={-1}>Pilih kelompok untuk melihat hasil cek.</p>}
              </>
            ) : (
              <div className={styles.result} data-status="unknown">
                <h2 id="hasil-cek" tabIndex={-1}>{statusLabel.unknown}</h2>
                <p>{scheduleUnavailableReason}</p>
              </div>
            )}
            {schedule && groupName && result && (
              <>
                <div className={styles.result} data-status={result.status}>
                  <h2 id="hasil-cek" tabIndex={-1}>Hasil cek terakhir · {groupName}</h2>
                  <p><strong>{statusLabel[result.status]}</strong></p>
                  {conflicts > 0 && uncertain > 0 && (
                    <p>{conflicts} tanggal bentrok; {uncertain} tanggal belum bisa dipastikan.</p>
                  )}
                  {result.status === 'clear' && <p>Bukan izin resmi sekolah.</p>}
                  {result.status === 'unknown' && <p>Konfirmasikan ke sekolah.</p>}
                </div>
                <ol className={`${styles.rows} ${styles.resultRows}`} role="list">
                  {result.dates.map((day, index) => {
                    const semester = day.date && isCalendarDate(day.date) ? semesterForDate(day.date) : undefined
                    return (
                      <li key={index} className={styles.stage}>
                        <div>
                          <p><strong>{day.name}</strong></p>
                          {day.date && isCalendarDate(day.date) && <time dateTime={day.date}>{formatCalendarDate(day.date)}</time>}
                        </div>
                        <div>
                          <p><strong>{statusLabel[day.status]}</strong></p>
                          <p>{day.reason}</p>
                          {semester === 'gasal' && blockSource && day.date && blockAt(schedule, day.date) && (
                            <p className={styles.eyebrow}>Peta blok Gasal · edisi {blockSource.version}</p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
                <div className={styles.actions}>
                  <a className={styles.textLink} href="#kelas">Ubah kelompok</a>
                  {[...semesterDates].map(([semester, date]) => {
                    const params = new URLSearchParams({ kelas: schedule.id, semester, bulan: date.slice(0, 7), tanggal: date })
                    return (
                      <a key={semester} className={styles.textLink} href={`/kalender?${params}#jadwal`}>
                        Kalender {semester === 'gasal' ? 'Gasal' : 'Genap (contoh)'} · {groupName}
                      </a>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </details>}

        {published?.registrationMode === 'mandiri' && published.registrationUrl && (
          <section className={styles.sectionContent}>
            <h2>Pendaftaran</h2>
            <p>{fixture
              ? 'Simulasi tautan penyelenggara. Klik tidak mencatat pendaftaran di KATALIS.'
              : 'Daftar di situs penyelenggara. Membuka tautan tidak berarti kamu sudah terdaftar.'}</p>
            <a className={styles.secondary} href={published.registrationUrl}>{fixture ? 'Buka tautan simulasi' : 'Buka pendaftaran resmi'}</a>
          </section>
        )}
        </div>
        </div>
      </article>
    </main>
  )
}
