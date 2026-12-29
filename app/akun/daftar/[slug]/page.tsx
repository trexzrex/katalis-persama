import type { Metadata } from 'next'
import { MotionArt } from '../../../motion-art'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { formatCalendarDate, formatCalendarMonth, formatCalendarRange, monthView } from '../../../../lib/calendar-date'
import {
  formatApplicationDeadline, formatWita, isUpcomingApplicationDeadline, REGISTRATION_RESULT, registrationConfig,
  registrationPath, registrationRevision, requestRegistration, scheduleResultLabel,
} from '../../../../lib/competition-registration'
import { blockAt, currentCalendar, type classGroups, type checkAttendance, type getClassSchedule } from '../../../../lib/school-schedule'
import { ACCOUNT_RESULT_ID, CRYSTAL_DEMO_SLUG, isSession, studentCookie } from '../../../../lib/student-auth'
import { portalAccess } from '../../../../lib/student-portal'
import { getPublishedCompetition } from '../../../../lib/webpersama-catalog'
import site from '../../../site.module.css'
import { DecisionBadge } from '../../decision-badge'
import styles from '../../applications.module.css'
import { DemoGroupHint, DemoGroupSelect, DemoPhoneStep } from './demo-controls'

export const metadata: Metadata = { title: 'Pengajuan lomba', robots: { index: false, follow: false } }

const notices = {
  'invalid-fields': 'Pilih kelompok kelas dari daftar.',
  changed: 'Sesi atau informasi lomba berubah. Periksa kembali tenggat dan hasil cek sebelum mengirim.',
  unavailable: 'Pengajuan belum bisa dipastikan. Periksa bukti sebelum mencoba lagi.',
} as const

type Stage = { name: string; date: string | null }
type CheckedStage = Stage & { status: keyof typeof scheduleResultLabel; reason: string }
type ClassSchedule = NonNullable<ReturnType<typeof getClassSchedule>>
const shortDay = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const januaryScheduleNote = 'Jadwal resmi sekolah untuk Januari belum tersedia.'

function CheckedDates({ stages, overall }: { stages: readonly CheckedStage[]; overall: CheckedStage['status'] }) {
  return <ul className={styles.checkedDates} role="list">
    {stages.map((stage, index) => (
      <li key={index}>
        {stage.date ? <time dateTime={stage.date}>{formatCalendarDate(stage.date)}</time> : 'Tanggal belum diumumkan'}
        {' · '}{stage.name}: {stage.status !== overall && `${scheduleResultLabel[stage.status]}. `}{stage.reason}
      </li>
    ))}
  </ul>
}

function ApplicationCheck({ result, schedule, groupName, focus, demo, januaryUnavailable }: {
  result: ReturnType<typeof checkAttendance<Stage>>; schedule: ClassSchedule; groupName: string
  focus: boolean; demo: boolean; januaryUnavailable: boolean
}) {
  const dated = result.dates.flatMap(({ date }) => date ? [date] : [])
  const multipleYears = new Set(dated.map(date => date.slice(0, 4))).size > 1
  return (
    <section className={styles.result} data-status={result.status} aria-labelledby="judul-hasil-cek">
      {result.status !== 'clear' && (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" aria-hidden="true">
          {demo && result.status === 'unknown'
            ? <><circle cx="8" cy="8" r="6.5" /><path d="M8 7.5v4M8 4.25v1" /></>
            : <><path d="M8 1.75 15 14H1L8 1.75ZM8 5.5v4" /><circle cx="8" cy="11.75" r=".45" /></>}
        </svg>
      )}
      <h3 id="judul-hasil-cek">
        <span id={focus ? REGISTRATION_RESULT : undefined} tabIndex={-1}>{scheduleResultLabel[result.status]}{!demo && ` · ${groupName}`}</span>
      </h3>
      {januaryUnavailable ? <p>{januaryScheduleNote} Konfirmasi ke sekolah.</p> : result.status !== 'clear' && (
        <ul className={styles.checkSummary} role="list">
          {result.dates.map((stage, index) => {
            if (stage.status === 'clear') return null
            if (!stage.date) {
              // The stage list already says the date hasn't been announced.
              const name = stage.name.trim().replace(/^Jika lolos:\s*/i, '') || 'Tahap lomba'
              return <li key={index}>{name.charAt(0).toLocaleUpperCase('id-ID') + name.slice(1)} belum bisa dicek.</li>
            }
            const date = stage.date
            const day = <time dateTime={date}>{multipleYears ? formatCalendarDate(date) : shortDay.format(new Date(date))}</time>
            const repeated = dated.indexOf(date) !== dated.lastIndexOf(date)
            const period = stage.status === 'conflict' ? blockAt(schedule, date) : undefined
            if (period) {
              const range = multipleYears || period.start.slice(0, 4) !== period.end.slice(0, 4)
                ? formatCalendarRange(period.start, period.end)
                : shortDay.formatRange(new Date(period.start), new Date(period.end))
              return <li key={index}>{day}{repeated && ` · ${stage.name}`} masuk blok lab {range} untuk kelompokmu.</li>
            }
            return (
              <li key={index}>
                {day}{repeated && ` · ${stage.name}`}: {stage.status !== result.status && `${scheduleResultLabel[stage.status]}. `}{stage.reason}
              </li>
            )
          })}
        </ul>
      )}
      {result.status === 'unknown' && !januaryUnavailable && <p>Konfirmasi jadwal ke sekolah.</p>}
    </section>
  )
}

const weekdays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const shortDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function AttendanceCalendar({ stages, demo, januaryUnavailable }: {
  stages: readonly (Stage | CheckedStage)[]; demo: boolean; januaryUnavailable: boolean
}) {
  const marks = new Map<string, 'conflict' | 'unknown' | 'clear' | 'attendance'>()
  for (const stage of stages) {
    if (!stage.date) continue
    const mark = 'status' in stage ? stage.status : 'attendance'
    const current = marks.get(stage.date)
    if (!current || mark === 'conflict' || (mark === 'unknown' && current !== 'conflict')) marks.set(stage.date, mark)
  }
  const months = [...new Set([...marks.keys()].map(date => date.slice(0, 7)))].sort()
  if (!months.length) return null

  return (
    <details className={styles.calendarDisclosure} open={demo || undefined}>
      <summary>
        <span className={styles.openLabel}>Lihat kalender bulanan</span>
        <span className={styles.closeLabel}>Tutup kalender bulanan</span>
      </summary>
      <div className={styles.months}>
        {months.map(month => {
          const day = `${month}-01`
          const last = new Date(`${day}T00:00:00Z`)
          last.setUTCMonth(last.getUTCMonth() + 1, 0)
          const { weeks } = monthView({ start: day, end: last.toISOString().slice(0, 10) }, day)
          const table = (
            <table key={month} className={styles.month}>
              <caption>{formatCalendarMonth(month)}</caption>
              <thead><tr>{weekdays.map((weekday, index) => <th scope="col" key={weekday} abbr={weekday}>{shortDays[index]}</th>)}</tr></thead>
              <tbody>{weeks.map((week, index) => (
                <tr key={index}>{week.map((date, column) => {
                  const mark = date ? marks.get(date) : undefined
                  return (
                    <td key={column} data-mark={mark}>
                      {date && <time dateTime={date}>{Number(date.slice(-2))}</time>}
                      {mark === 'conflict' && <span className={styles.labStroke} aria-hidden="true" />}
                      {mark === 'unknown' && <span className={styles.uncertaintyMark} aria-hidden="true">?</span>}
                      {mark && <span className={styles.srOnly}> · Wajib hadir{mark === 'attendance' ? '' : ` · ${scheduleResultLabel[mark]}`}</span>}
                    </td>
                  )
                })}</tr>
              ))}</tbody>
              {demo && <tfoot><tr><td colSpan={7} className={styles.monthLegend}>
                <ul role="list">
                  <li><span className={styles.legendMarker} aria-hidden="true"><span className={styles.labStroke} /></span>Bentrok dengan blok lab</li>
                  <li><span className={styles.legendMarker} aria-hidden="true">?</span>Jadwal belum pasti</li>
                  <li><span className={styles.legendMarker} aria-hidden="true">–</span>Ada catatan jadwal</li>
                </ul>
                {januaryUnavailable && <p>{januaryScheduleNote}</p>}
              </td></tr></tfoot>}
            </table>
          )
          return demo ? <div key={month} className={styles.monthCard}>{table}</div> : table
        })}
      </div>
      {!demo && <p className={styles.calendarKey}>
        Tanggal wajib hadir ditandai. {marksHas('conflict') && 'Coretan: bentrok blok lab. '}{marksHas('unknown') && '?: belum bisa dipastikan.'}
      </p>}
    </details>
  )

  function marksHas(mark: 'conflict' | 'unknown') {
    return Array.from(marks.values()).includes(mark)
  }
}

function GroupPicker({ path, schedule, error, demo, groups }: { path: string; schedule?: ClassSchedule; error?: string; demo?: boolean; groups: typeof classGroups }) {
  if (demo) return (
    <form action={`${path}#${REGISTRATION_RESULT}`} method="get" className={styles.groupForm} aria-label="Cek jadwal kelompok" autoComplete="off">
      <DemoGroupSelect group={error ? undefined : schedule?.id} errorId={error ? 'galat-kelompok' : undefined} />
      {error && <p id="galat-kelompok" className={styles.error}>{error}</p>}
    </form>
  )

  return (
    <form action={`${path}#${REGISTRATION_RESULT}`} method="get" className={styles.groupForm} aria-label="Cek jadwal kelompok" autoComplete="off">
      <label htmlFor="kelas">Kelompok kelas (wajib)</label>
      <select id="kelas" name="kelas" defaultValue={schedule?.id ?? ''} required
        aria-describedby={error ? 'galat-kelompok' : schedule ? 'panduan-ubah-kelompok' : undefined}
        aria-invalid={error ? true : undefined}>
        <option value="" disabled>Pilih kelompok kelas</option>
        {groups.map(({ grade, groups }) => (
          <optgroup key={grade} label={`Tingkat ${grade}`}>
            {groups.map(({ id, group }) => <option key={id} value={id}>{grade} {group}</option>)}
          </optgroup>
        ))}
      </select>
      {error && <p id="galat-kelompok" className={styles.error}>{error}</p>}
      {schedule && !error && (
        <p id="panduan-ubah-kelompok" className={styles.muted}>
          <strong className={styles.pendingGroup}>Pilihan belum diterapkan. </strong>
          Tekan Cek jadwal kelompok untuk menerapkan pilihan.
        </p>
      )}
      <button type="submit" className={`${site.button} ${styles.secondaryButton}`}>Cek jadwal kelompok</button>
    </form>
  )
}

export default async function RegistrationPage({ params, searchParams }: PageProps<'/akun/daftar/[slug]'>) {
  const [{ slug }, { kelas, pesan, ulang, simulasi }] = await Promise.all([params, searchParams])
  const path = registrationPath(slug)
  const config = registrationConfig()
  if (!config || !path || (config.fixture && slug !== CRYSTAL_DEMO_SLUG)) notFound()

  const access = await portalAccess()
  const login = `/akun?daftar=${slug}`
  if (access !== 'ok') {
    const notice = access === 'invalid' ? '&pesan=sessionEnded' : ''
    redirect(`${login}${notice}#${ACCOUNT_RESULT_ID}`)
  }
  const session = (await cookies()).get(studentCookie(config).name)?.value
  if (!isSession(session)) redirect(`${login}#${ACCOUNT_RESULT_ID}`)

  const [competition, result] = await Promise.all([
    getPublishedCompetition(slug), requestRegistration(config, { action: 'status', slug, session }),
  ])
  if (result.status === 'invalid') redirect(`${login}&pesan=sessionEnded#${ACCOUNT_RESULT_ID}`)

  const demo = Boolean(config.fixture)
  const entry = competition.kind === 'ready' && competition.source === (demo ? 'crystal-demo' : 'production') ? competition.entry : null
  const receipt = result.status === 'received' ? result.receipt : null
  const decision = result.status === 'received' ? result.decision : undefined
  const saveUncertain = pesan === 'unavailable'
  const nameMissing = result.status === 'name-missing'
  if (entry && !entry.applicationDeadline && !receipt && result.status === 'closed') redirect(`/lomba/${slug}`)
  if (!entry && !receipt && competition.kind !== 'unavailable' && result.status === 'closed') notFound()

  const { getClassSchedule, classGroups, checkAttendance } = await currentCalendar()
  const selected = getClassSchedule(kelas)
  const canApply = result.status === 'open' && isUpcomingApplicationDeadline(result.deadline) && entry?.registrationMode === 'sekolah' &&
    entry.applicationDeadline === result.deadline && classGroups.length > 0
  const schedule = demo && kelas !== 'X-A1' ? undefined : selected
  const groupName = schedule ? (demo ? 'Contoh A' : `${schedule.grade} ${schedule.group}`) : ''
  const groupError = canApply && (pesan === 'invalid-fields' || (kelas !== undefined && !schedule)) ? notices['invalid-fields'] : undefined
  const checked = canApply && schedule && entry && !groupError && !saveUncertain ? checkAttendance(schedule, entry.attendanceStages) : undefined
  const januaryUnavailable = demo && checked?.status === 'unknown' && checked.dates.length > 0 && checked.dates.every(stage =>
    stage.date?.slice(5, 7) === '01' && stage.reason.startsWith('Jadwal blok per kelas semester genap belum terbit.'))
  const stages = checked?.dates ?? entry?.attendanceStages ?? []
  const notice = typeof pesan === 'string' && Object.hasOwn(notices, pesan) ? notices[pesan as keyof typeof notices] : groupError
  const uncertain = !receipt && (result.status === 'unavailable' || competition.kind === 'unavailable' ||
    (result.status === 'open' && isUpcomingApplicationDeadline(result.deadline) && !canApply))
  const showForm = canApply && entry && result.status === 'open' && !saveUncertain
  if (demo && showForm && simulasi === 'telepon') {
    const continueTo = schedule ? `${path}?${new URLSearchParams({ kelas: schedule.id })}` : path
    return (
      <main id="konten" tabIndex={-1} className={`${site.main} ${styles.applicationPage} ${styles.receiptPage}`}>
        <a className={styles.actionLink} href={`/lomba/${slug}`}>Kembali</a>
        <h1>Kelola akun</h1>
        <DemoPhoneStep continueTo={continueTo} />
        <p className={styles.muted}>Simulasi desain · Tidak menyimpan data nyata</p>
        <noscript><a className={styles.actionLink} href={continueTo}>Lanjut ke formulir pengajuan</a></noscript>
      </main>
    )
  }

  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${styles.applicationPage} ${receipt ? styles.receiptPage : ''}`} data-crystal-form={demo && showForm || undefined}>
      <header className={styles.applicationHeader}>
        <a className={`${styles.actionLink} ${styles.back}`} href={receipt ? '/akun' : entry ? `/lomba/${slug}` : '/lomba'}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M14 8H3m5-5L3 8l5 5" /></svg>
          {receipt ? 'Kembali ke Akun' : entry ? 'Kembali ke detail lomba' : 'Kembali ke katalog'}
        </a>
        <div className={styles.applicationTitle}>
          <h1 id={showForm && !notice && !checked ? REGISTRATION_RESULT : undefined} tabIndex={-1}>
            {receipt ? 'Bukti pengajuan' : 'Formulir pengajuan'}
          </h1>
          {entry && <p className={styles.competitionTitle}>{entry.title}</p>}
          {demo && <p className={styles.muted}>Simulasi · Bukan pengajuan nyata</p>}
        </div>
        {!receipt && canApply && result.status === 'open' && (
          <dl className={styles.deadline}>
            <dt>Tenggat sekolah</dt>
            <dd><time dateTime={`${result.deadline}:00+08:00`}>{formatApplicationDeadline(result.deadline).replace(' pukul ', ', ')}</time></dd>
          </dl>
        )}
      </header>

      {receipt ? (
        <>
          <section className={`${styles.card} ${styles.receiptCard}`} aria-labelledby={REGISTRATION_RESULT}>
            <h2 id={REGISTRATION_RESULT} tabIndex={-1}>Pengajuan tercatat di KATALIS</h2>
            <MotionArt kind={decision === 'approved' ? 'Izin' : 'Pengajuan'} />
            <p className={styles.receiptMeta}>Kelompok {demo ? 'Contoh A' : receipt.group.replace('-', ' ')}
              <time dateTime={receipt.receivedAt}>{formatWita(receipt.receivedAt)}</time>
            </p>
            <DecisionBadge decision={decision} />
            <p>{decision === 'approved' ? 'Peninjau akan menghubungimu secara pribadi.'
              : decision === 'pending' ? 'Tidak perlu mengirim ulang. Cek keputusan di Akun.'
                : 'Bukti tetap tersimpan. Izin diputuskan oleh sekolah.'}</p>
          </section>
          <p className={styles.receiptDisclaimer}>Bukti ini bukan konfirmasi pendaftaran dari penyelenggara.</p>
          <section className={styles.receiptFoot} aria-labelledby="hasil-saat-kirim">
            <h2 id="hasil-saat-kirim">Hasil cek saat dikirim</h2>
            <p><strong>{scheduleResultLabel[receipt.result.status]}</strong></p>
            <CheckedDates stages={receipt.result.dates} overall={receipt.result.status} />
          </section>
        </>
      ) : showForm ? (
        <div className={styles.formLayout}>
          {notice && (
            <div className={styles.formNotices}>
              <p id={REGISTRATION_RESULT} tabIndex={-1} className={styles.error}>
                {notice}{groupError && <>{' '}<a href="#kelas">Buka pemilih kelompok</a></>}
              </p>
            </div>
          )}
          <div className={styles.formContent}>
            <section className={styles.formCard} aria-label="Isi pengajuan">
              <div className={`${styles.identity} ${styles.formName}`}>
                <dl><dt>Nama sesuai daftar sekolah</dt><dd>{result.officialName}</dd></dl>
                <p>{demo ? 'Hubungi sekolah jika nama keliru.' : 'Petugas menerima nama dan kelas. Jika keliru, hubungi sekolah.'}</p>
              </div>
              <h2 className={styles.mobileCheckHeading}>Cek bentrok jadwal</h2>
              {schedule && !groupError && !demo ? (
                <dl className={styles.appliedGroup}>
                  <dt>Kelompok kelas</dt>
                  <dd>
                    <details className={styles.changeGroup}>
                      <summary>
                        <span><span className={styles.srOnly}>Ubah kelompok kelas: </span>{groupName}</span>
                      </summary>
                      <GroupPicker path={path} schedule={schedule} groups={classGroups} />
                    </details>
                  </dd>
                </dl>
              ) : <GroupPicker path={path} schedule={schedule} error={groupError} demo={demo} groups={classGroups} />}
            </section>
            <section className={styles.calendarSection} aria-label="Tanggal dan hasil cek jadwal">
              {!demo && <h2 className={styles.desktopCheckHeading}>Cek bentrok jadwal</h2>}
              <div className={styles.stageSchedule}>
                <p><strong>Tanggal lomba</strong></p>
                {stages.length > 0 ? <ul role="list">
                  {stages.map((stage, index) => (
                    <li key={index}>
                      {stage.date ? <><time dateTime={stage.date}>{demo ? shortDay.format(new Date(stage.date)) : formatCalendarDate(stage.date)}</time> · {demo && stage.name === 'Jika lolos: Final' ? 'Final (jika lolos)' : stage.name}</>
                        : <>{stage.name} · Tanggal belum diumumkan</>}
                    </li>
                  ))}
                </ul> : <p>Tanggal wajib hadir belum diumumkan.</p>}
              </div>
              {checked && schedule && !groupError ? (
                <ApplicationCheck result={checked} schedule={schedule} groupName={groupName} focus={!notice} demo={demo} januaryUnavailable={januaryUnavailable} />
               ) : demo ? <DemoGroupHint /> : <p className={styles.muted}>Pilih kelompok untuk melihat hasil cek.</p>}
              {checked && <p className={styles.muted}>{checked.status === 'clear' ? 'Bukan izin resmi sekolah.' : 'Hasil cek bukan izin sekolah.'}</p>}
              {(!demo || checked) && <AttendanceCalendar stages={stages} demo={demo} januaryUnavailable={januaryUnavailable} />}
            </section>
            {!demo && <a className={`${styles.actionLink} ${styles.openAccount} ${styles.desktopAccount}`} href="/akun">Buka Akun</a>}
            <div className={styles.formActions}>
              {checked && schedule && !groupError ? (
                <form action={`${path}/kirim`} method="post" className={styles.submitForm} aria-label="Kirim pengajuan lomba">
                  <input type="hidden" name="kelas" value={schedule.id} />
                  <input type="hidden" name="revisi" value={registrationRevision(session, slug, result.deadline, entry.attendanceStages)} />
                  <p className={styles.muted}>Satu pengajuan per akun per lomba.</p>
                  <span id="kelompok-pengajuan" className={styles.srOnly}>Pengajuan memakai kelompok {groupName}.</span>
                  <button type="submit" className={site.button} aria-describedby="kelompok-pengajuan">Kirim pengajuan</button>
                </form>
              ) : (
                <div className={styles.submitForm}>
                  <p className={styles.muted}>Satu pengajuan per akun per lomba.</p>
                  <button type="button" className={site.button} disabled>Kirim pengajuan</button>
                </div>
              )}
            </div>
          </div>
          <a className={`${styles.actionLink} ${styles.openAccount} ${styles.mobileAccount}`} href="/akun">Buka Akun</a>
        </div>
      ) : (
        <section className={styles.card} aria-labelledby="judul-status">
          <h2 id="judul-status">
            <span id={REGISTRATION_RESULT} tabIndex={-1}>
              {nameMissing ? 'Nama belum tercatat di akun ini'
                : saveUncertain ? 'Penyimpanan belum bisa dipastikan'
                  : uncertain ? 'Pengajuan belum bisa dimuat' : 'Pengajuan ditutup'}
            </span>
          </h2>
          <p>
            {nameMissing ? 'Hubungi sekolah untuk memperbarui catatan namamu sebelum mengajukan lomba.'
              : saveUncertain ? notices.unavailable
                : uncertain ? 'Muat ulang untuk memeriksa status pengajuan.'
                  : 'Sekolah tidak sedang menerima pengajuan untuk lomba ini.'}
          </p>
          {(uncertain || saveUncertain) && (
            <form action={`${path}#${REGISTRATION_RESULT}`} method="get" aria-labelledby="judul-status">
              {/* Change the query so a retry of the same fragment fetches a fresh document. */}
              {!saveUncertain && ulang !== '1' && <input type="hidden" name="ulang" value="1" />}
              <button type="submit" className={`${styles.actionLink} ${styles.retry}`}>
                {saveUncertain ? 'Periksa bukti pengajuan' : 'Muat ulang'}
              </button>
            </form>
          )}
        </section>
      )}
      {!receipt && !showForm && <a className={styles.actionLink} href="/akun">Buka Akun</a>}
    </main>
  )
}
