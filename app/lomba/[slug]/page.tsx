import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { formatCalendarDate } from '../../../lib/calendar-date'
import { formatApplicationDeadline, isUpcomingApplicationDeadline, registrationConfig, registrationPath, requestRegistration } from '../../../lib/competition-registration'
import { competitions } from '../../../lib/competitions'
import { APPLICATION_RESULT, APPLICATION_SLUG, applicationConfig } from '../../../lib/school-application'
import { classGroups, getClassSchedule, isCalendarDate } from '../../../lib/school-schedule'
import { CRYSTAL_DEMO_SLUG, crystalFixture, isSession, studentCookie } from '../../../lib/student-auth'
import { requirePortalAccess } from '../../../lib/student-portal'
import { getPublishedCompetition } from '../../../lib/webpersama-catalog'
import { PortalIcon } from '../../portal-icons'
import styles from '../lomba.module.css'

type CompetitionPageProps = PageProps<'/lomba/[slug]'>
const conditionalSuffix = /\s*[·,–—(-]?\s*\b(?:wajib\s+)?jika\s+lolos\b\)?\s*$/iu
const conditionalPrefix = /^\s*(?:wajib\s+)?jika\s+lolos\s*[:·,–—-]\s*/iu
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

async function getCompetition({ params, searchParams }: CompetitionPageProps) {
  const [{ slug }, { simulasi, kelas }] = await Promise.all([params, searchParams])
  const path = `/lomba/${slug}`
  const phone = slug === CRYSTAL_DEMO_SLUG && simulasi === 'telepon' && crystalFixture()
  await requirePortalAccess(phone ? `${path}?simulasi=telepon${kelas === 'X-A1' ? '&kelas=X-A1' : ''}` : path)
  const competition = process.env.NODE_ENV === 'development' && competitions.find((entry) => entry.slug === slug)
  if (competition) return { kind: 'example', entry: competition } as const
  const published = await getPublishedCompetition(slug)
  if (published.kind === 'ready' || published.kind === 'unavailable') return published
  notFound()
}

export async function generateMetadata(props: CompetitionPageProps): Promise<Metadata> {
  const result = await getCompetition(props)
  if (result.kind === 'unavailable') return { title: 'Info lomba belum bisa dimuat' }
  return { title: result.entry.title, description: result.entry.summary }
}

export default async function CompetitionDetailPage(props: CompetitionPageProps) {
  const { params, searchParams } = props
  const [entry, query] = await Promise.all([getCompetition(props), searchParams])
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
  const crystalTeam = schoolRoute && slug === CRYSTAL_DEMO_SLUG
  const crystalDemo = entry.kind === 'ready' && entry.source === 'crystal-demo'
  const posterDemo = !process.env.VERCEL && process.env.KATALIS_UI_PILOT === '1' && slug === 'contoh-poster-lokal'
  const application = fixture && competition.slug === APPLICATION_SLUG && schoolRoute && applicationConfig()
  const deadline = published?.applicationDeadline
  const upcoming = isUpcomingApplicationDeadline(deadline)
  const closed = !fixture && Boolean(deadline) && !upcoming
  const registrationSettings = !fixture && schoolRoute ? registrationConfig() : null
  const registration = registrationSettings ? registrationPath(competition.slug) : null
  const registrationQuery = new URLSearchParams()
  if (schedule && (!crystalDemo || schedule.id === 'X-A1')) registrationQuery.set('kelas', schedule.id)
  if (crystalDemo && query.simulasi === 'telepon') registrationQuery.set('simulasi', 'telepon')
  const registrationHref = registration && registrationQuery.size ? `${registration}?${registrationQuery}` : registration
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
  // The catalog supplies stage names, not a conditional-attendance flag.
  const stages = competition.attendanceStages.map((stage, index) => {
    const name = stage.name.replace(conditionalPrefix, '').replace(conditionalSuffix, '').trim()
    const conditional = name !== stage.name.trim() || (entry.kind === 'example' && competition.slug === 'tantangan-inovasi-kimia' && index === 1)
    return { ...stage, name: conditional ? name || stage.name : stage.name, conditional, index }
  })

  return (
    <main id="konten" tabIndex={-1} className={`${styles.page} ${styles.detail}`} data-lomba-detail-preview={crystalDemo || posterDemo || undefined}>
      <article className={styles.detailArticle}>
        <a className={`${styles.textLink} ${styles.back}`} href="/lomba">
           <PortalIcon name="back" className={styles.arrow} />
          Kembali ke katalog
        </a>

        <header className={styles.intro}>
          <h1>{competition.title}</h1>
          <p className={styles.eyebrow}>
            {posterDemo ? (canApply ? 'Simulasi · Pendaftaran dibuka' : 'Simulasi desain')
              : fixture || crystalDemo ? 'Simulasi · Bukan pengajuan nyata'
              : schoolRoute ? 'Pendaftaran lewat sekolah' : published ? 'Daftar mandiri' : 'Lomba contoh · Jalur belum diumumkan'}
          </p>
        </header>

        <div className={styles.detailLayout} data-school={schoolRoute || undefined}>
        {schoolRoute && (
          <section className={styles.cutoff} aria-label="Status pendaftaran" data-closed={closed || undefined}>
            <h2 className={styles.cutoffHeading}>Status pendaftaran</h2>
            <div className={styles.sectionContent}>
              {closed && deadline ? (
                <>
                  <p className={styles.deadlineLabel}>{posterDemo ? 'Pendaftaran ditutup' : 'Pengajuan ditutup'}</p>
                  <p className={styles.registrationNote}>Tenggat sekolah: <time dateTime={`${deadline}:00+08:00`}>{formatApplicationDeadline(deadline).replace(' pukul ', ', ')}</time></p>
                </>
              ) : (
                <>
                  {!application && !canApply && !receiptHref && <p className={styles.badge} data-state="pending">{intakeNotice}</p>}
                  <p className={styles.deadlineLabel}>Tenggat sekolah</p>
                  <p className={styles.deadlineDate} data-emphasis={crystalTeam || undefined}>{deadline
                    ? <time dateTime={`${deadline}:00+08:00`}>{formatApplicationDeadline(deadline).replace(' pukul ', ', ')}</time>
                    : 'Belum diumumkan'}</p>
                  <p className={styles.registrationNote}>{application
                    ? 'Pakai akun uji. KATALIS mencatat pengajuan dan mengecek tanggal wajib hadir dengan jadwal fiktif.'
                    : intake?.status === 'name-missing' ? 'Hubungi sekolah untuk memperbarui catatan namamu.'
                       : (crystalDemo || posterDemo) && canApply ? 'Sekolah mendaftarkanmu jika pengajuan disetujui.' : 'Persetujuan sekolah belum berarti terdaftar di panitia.'}</p>
                </>
              )}
            </div>
            {application ? <a className={styles.primary} href={APPLICATION_RESULT}>Ajukan lewat sekolah</a>
              : registrationHref && canApply ? <a className={styles.primary} href={registrationHref}>Daftar</a>
               : receiptHref && <a className={styles.textLink} href={receiptHref}>Lihat pengajuan di Akun</a>}
          </section>
        )}

        <div className={styles.detailContent}>
         <section className={styles.sectionContent} aria-labelledby="timeline-lomba">
           <h2 id="timeline-lomba" className={styles.timelineHeading}>Timeline Lomba</h2>
           <dl className={styles.timeline}>
            {stages.map(stage => {
              const date = stage.date && isCalendarDate(stage.date) ? stage.date : null
              return (
                <div key={stage.index} className={styles.timelineRow} data-undated={!date || undefined}>
                  <dt>{stage.name}</dt>
                  <dd>
                    {date ? <time dateTime={date}>{crystalTeam ? shortDate.format(new Date(date)) : formatCalendarDate(date)}</time> : 'Tanggal belum diumumkan'}
                    {stage.conditional && (!posterDemo || date) && ' · Wajib jika lolos'}
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>

         <details className={styles.requirements}>
           <summary>Syarat</summary>
           {!crystalDemo && !posterDemo && (competition.summary.trim() || competition.description.trim()) && (
             <div className={styles.sectionContent}>
               {competition.summary.trim() && <p>{competition.summary}</p>}
               {competition.description.trim() && competition.description !== competition.summary && <p>{competition.description}</p>}
             </div>
           )}
           <dl className={styles.facts}>
            <div>
               <dt>{crystalDemo ? 'Tim lomba' : 'Ketentuan lomba'}</dt>
               <dd>{published?.requirements.trim() || 'Belum diinformasikan'}</dd>
             </div>
             {!crystalDemo && published?.organizer.trim() && <div><dt>Penyelenggara</dt><dd>{published.organizer}</dd></div>}
             {crystalDemo && <div><dt>Pengajuan KATALIS</dt><dd>1 pengajuan per siswa.</dd></div>}
            {published?.fee?.trim() && <div><dt>Biaya</dt><dd>{published.fee}</dd></div>}
            <div>
              <dt>Tenggat penyelenggara</dt>
              <dd>
                <time dateTime={competition.registrationDeadline}>{formatCalendarDate(competition.registrationDeadline)}</time>
                {published?.sourceUrl
                  ? <a className={styles.textLink} href={published.sourceUrl}>Situs penyelenggara</a>
                  : <p className={styles.eyebrow}>Sumber resmi belum tersedia.</p>}
              </dd>
            </div>
          </dl>
        </details>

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
