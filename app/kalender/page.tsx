import type { Metadata } from 'next'
import { formatCalendarDate, formatCalendarMonth, monthView } from '../../lib/calendar-date'
import { currentCalendar, scheduleUnavailableReason, schoolDay } from '../../lib/school-schedule'
import { Popup } from '../popup'
import { requirePortalAccess } from '../../lib/student-portal'
import styles from '../school-schedule.module.css'
import site from '../site.module.css'
import calendar from './month-calendar.module.css'

export async function generateMetadata(): Promise<Metadata> {
  await requirePortalAccess('/kalender')
  return {
    title: 'Kalender kelas',
    description: 'Peta blok per kelas dan kalender pendidikan SMK SMAK Makassar.',
  }
}

const colors = { Libur: '#dc3846', Lab: '#efb400', Ujian: '#8654c8', Agenda: '#2777c9', Teori: '#16947a' }
type Category = keyof typeof colors
function dot(category: Category) { return <i key={category} aria-hidden="true" style={{backgroundColor:colors[category]}} /> }
const dayStatus = {
  conflict: 'Bentrok — blok lab',
  unknown: 'Belum bisa dipastikan',
  clear: 'Tidak bentrok menurut jadwal',
}
const exampleNotice = 'Contoh dari jadwal Gasal — jadwal resmi Genap belum terbit.'

type DateWindow = { start: string; end: string }
const includesDay = (range: DateWindow, day: string) => range.start <= day && day <= range.end

export default async function CalendarPage({ searchParams }: PageProps<'/kalender'>) {
  await requirePortalAccess('/kalender')
  const query = await searchParams
  const { agendaFor, blockKind, blockSource, calendarBlockPeriods, checkAttendance, classGroups,
    getClassSchedule, managed: localCalendar, scheduleDisagreements, semesterRange } = await currentCalendar()
  const schedule = getClassSchedule(query.kelas)
  if (!blockSource) {
    return (
      <main id="konten" tabIndex={-1} className={`${site.container} ${calendar.page}`} data-calendar-screen>
        <header className={`${site.intro} ${calendar.intro}`}>
          <h1>Kalender kelas</h1>
          <p className={site.lead}>{scheduleUnavailableReason}</p>
        </header>
      </main>
    )
  }

  const semester = query.semester === 'genap' || (!query.semester && localCalendar && semesterRange('genap') && schoolDay() >= semesterRange('genap')!.start) ? 'genap' : 'gasal'
  const example = semester === 'genap' && !localCalendar
  const invalidSemester = query.semester !== undefined && query.semester !== 'gasal' && query.semester !== 'genap'
  const semesterName = semester === 'genap' ? 'Genap' : 'Gasal'
  const resultSemester = example ? 'Genap (contoh)' : semesterName
  const invalidGroup = Boolean(query.kelas) && !schedule
  const groupName = schedule ? `${schedule.grade} ${schedule.group}` : undefined
  const today = schoolDay()
  const terms = localCalendar ? ['gasal', 'genap'] as const : [semester] as const
  const events = [...new Set(terms.flatMap(t => agendaFor(t, schedule)))]
  const disagreements = terms.flatMap(t => scheduleDisagreements(t, schedule))
  const term = semesterRange(semester)
  const periods = terms.flatMap(t => calendarBlockPeriods(t, schedule))
  const range = localCalendar ? {start:semesterRange('gasal')!.start, end:semesterRange('genap')!.end} : term
  const previousSemester = query['semester-tampilan']
  const changedSemester = (previousSemester === 'gasal' || previousSemester === 'genap') && previousSemester !== semester
  const view = range && term ? monthView(range, today < term.start ? term.start : today > term.end ? term.end : today,
    changedSemester ? undefined : query.bulan, changedSemester ? undefined : query.tanggal) : undefined
  const filterError = invalidGroup || invalidSemester
  const monthDates = range && view ? view.weeks.flat().filter(date => date !== null && includesDay(range, date)) : []
  const dayChecks = !example && schedule ? checkAttendance(schedule, monthDates.map(date => ({ date }))).dates : []
  const checksByDate = new Map(dayChecks.map(check => [check.date, check]))
  function details(date: string) {
    const rows: [Category, string][] = []
    for (const e of events.filter(event => includesDay(event, date))) {
      const kind = /libur|cuti bersama|hari raya|tahun baru|kemerdekaan|wafat yesus|kenaikan yesus|maulid|isra mi|natal/i.test(e.label) ? 'Libur'
        : e.exams || /\b(PAS|PTS|ujian|remedial|asesmen)\b/i.test(e.label) ? 'Ujian' : 'Agenda'
      rows.push([kind, e.label])
    }
    const period = periods.find(p => includesDay(p,date))
    if (period) {
      const kind = blockKind(period)
      rows.push([kind === 'lab' ? 'Lab' : kind === 'teori' ? 'Teori' : /remedial|ujian/i.test(period.label) ? 'Ujian' : 'Agenda',
        [groupName,period.block,period.label].filter(Boolean).join(' · ')])
    }
    const check = checksByDate.get(date)
    const content = <div className={calendar.detail}>
      {rows.map(([k,label],i) => <p key={i}><small>{dot(k)}{k}</small><strong>{label}</strong></p>)}
      {!rows.length && <p>Belum ada agenda tercatat.</p>}
      {!schedule && <p>Pilih kelompok untuk melihat jadwal blok.</p>}
      {example && <p>{exampleNotice}</p>}
      {check && <p><strong>{dayStatus[check.status]}</strong>{check.reason} {check.status === 'clear' && 'Bukan izin resmi sekolah.'}</p>}
      {disagreements.some(range => includesDay(range,date)) && <p>Kalender dan peta blok berbeda. Konfirmasikan ke sekolah.</p>}
    </div>
    return { kinds:[...new Set(rows.map(([k]) => k))], content }
  }

  function calendarHref(query: Record<string, string>, target: string) {
    const params = new URLSearchParams({ ...(schedule && { kelas: schedule.id }), semester, ...query })
    return `/kalender?${params}#${target}`
  }

  return (
    <main id="konten" tabIndex={-1} className={`${site.container} ${calendar.page}`} data-calendar-screen>
      <header className={`${site.intro} ${calendar.intro}`}>
        <h1>Kalender kelas</h1>
        <p className={site.lead}>Jadwal <span className={calendar.fullIntro}>blok dan agenda sekolah</span><span className={calendar.shortIntro}>kelas</span> · {blockSource.year}.</p>
      </header>

      <search aria-label="Pilih kelompok dan semester" className={`${styles.search} ${calendar.filters}`}>
        {filterError && (
          <div id="jadwal" tabIndex={-1} className={styles.error}>
            {invalidGroup && <p id="kesalahan-kelompok">Kelompok tidak ditemukan. Pilih dari daftar.</p>}
            {invalidSemester && <p id="kesalahan-semester">Semester tidak dikenal. Tampilan menggunakan Gasal; pilih semester dari daftar.</p>}
          </div>
        )}
        <form method="get" action="/kalender#jadwal" autoComplete="off" className={`${styles.form} ${calendar.filterForm}`}>
          <div className={styles.field}>
            <label htmlFor="kelas">Kelompok kelas</label>
            <select id="kelas" name="kelas" defaultValue={schedule?.id ?? ''}
              aria-invalid={invalidGroup || undefined}
              aria-describedby={invalidGroup ? 'kesalahan-kelompok' : undefined}>
              <option value="">Tanpa kelompok</option>
              {classGroups.map(({ grade, groups }) => (
                <optgroup key={grade} label={`Tingkat ${grade}`}>
                  {groups.map(({ id, group }) => <option key={id} value={id}>{grade} {group}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="semester">Semester</label>
            <select id="semester" name="semester" defaultValue={semester}
              aria-invalid={invalidSemester || undefined}
              aria-describedby={invalidSemester ? 'kesalahan-semester' : undefined}>
              <option value="gasal">Gasal</option>
              <option value="genap">{localCalendar ? 'Genap' : 'Genap (contoh)'}</option>
            </select>
          </div>
          {view && (
            <>
              <input type="hidden" name="semester-tampilan" value={semester} />
              <input type="hidden" name="bulan" value={view.month} />
            </>
          )}
          <button className={styles.submit} type="submit">Tampilkan jadwal</button>
          <p className={styles.pending}>Pilihan belum diterapkan. Tekan Tampilkan jadwal untuk memperbarui hasil.</p>
        </form>
      </search>

      <section className={`${styles.section} ${calendar.resultSection}`} aria-labelledby={filterError ? 'judul-jadwal' : 'jadwal'}>
        <div className={calendar.resultHeader}>
          <h2 id={filterError ? 'judul-jadwal' : 'jadwal'} tabIndex={-1}>
            {groupName ? `${resultSemester} · Kelompok ${groupName}` : `${resultSemester} · Tanpa kelompok`}
          </h2>
          <a href="#kelas">Ubah pilihan</a>
        </div>
        {view?.invalidQuery && (
          <div className={styles.notice}>
            <p>Bulan atau tanggal di tautan tidak valid untuk semester {semesterName}.</p>
            <a className={site.textLink} href={calendarHref({}, 'jadwal')}>Buka tampilan awal {semesterName}</a>
          </div>
        )}
        {example && (
          <div className={styles.notice}>
            <p><strong>{exampleNotice}</strong></p>
            <p>Pola blok lab dan teori Gasal digeser ke awal Genap. Tanggal kosong tidak berarti libur. Contoh ini tidak dipakai untuk cek bentrok lomba.</p>
            {periods.length > 0 && <p className={styles.source}>Sumber contoh: {blockSource.file} · {blockSource.sheet} · edisi {blockSource.version}.</p>}
            <a className={site.textLink} href={calendarHref({ semester: 'gasal' }, 'jadwal')}>Kembali ke Gasal</a>
          </div>
        )}
        {schedule && !calendarBlockPeriods(semester,schedule).length && <p>Blok kelompok ini belum tersedia. Belum bisa dipastikan.</p>}
        {range && view && <div className={calendar.month}>
          <nav aria-label="Navigasi bulan">
            <h3 id="bulan-kalender" tabIndex={-1}>{formatCalendarMonth(view.month)}</h3>
            {(['previous','next'] as const).map(direction => {
              const before = direction === 'previous'
              const month = view[direction]
              if (!month) return null
              const params = { bulan: month, semester: localCalendar && month >= semesterRange('genap')!.start.slice(0,7) ? 'genap' : localCalendar ? 'gasal' : semester }
              return <a key={direction} aria-label={before ? 'Bulan sebelumnya' : 'Bulan berikutnya'} href={calendarHref(params,'bulan-kalender')}>{before ? '‹' : '›'}</a>
            })}
          </nav>
          <table aria-labelledby="bulan-kalender">
            <thead><tr>{['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{view.weeks.map((week,index) => <tr key={index}>{week.map((date,col) => {
              if (!date || !includesDay(range,date)) return <td key={col} />
              const { kinds, content } = details(date)
              const title = formatCalendarDate(date)
              return <td key={date}><Popup className={calendar.day} title={title} description={[title, date === today && 'Hari ini', ...kinds].filter(Boolean).join(', ')}
                fallback={calendarHref({tanggal:date},'rincian-tanggal')}
                label={<><time dateTime={date} aria-current={date === today ? 'date' : undefined}>{Number(date.slice(-2))}</time><span>{kinds.map(dot)}</span></>}>
                {content}
              </Popup></td>
            })}</tr>)}</tbody>
          </table>
          <div className={calendar.legend}>{(Object.keys(colors) as Category[]).map(k => <span key={k}>{dot(k)}{k}</span>)}</div>
          {view.selected && query.tanggal === view.selected && <section id="rincian-tanggal"><h3>{formatCalendarDate(view.selected)}</h3>{details(view.selected).content}</section>}
        </div>}
        <p>Ketuk tanggal untuk melihat detail.</p>
      </section>
    </main>
  )
}
