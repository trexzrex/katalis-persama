import type { Metadata } from 'next'
import { formatCalendarDate, formatCalendarMonth, formatCalendarRange, monthView } from '../../lib/calendar-date'
import {
  agendaFor, blockAt, blockKind, blockSource, calendarBlockPeriods, checkAttendance, classGroups,
  getClassSchedule, scheduleDisagreements, scheduleUnavailableReason, schoolDay, semesterRange,
} from '../../lib/school-schedule'
import { requirePortalAccess } from '../../lib/student-portal'
import styles from '../school-schedule.module.css'
import { PortalIcon } from '../portal-icons'
import site from '../site.module.css'
import { MonthCalendar, type CalendarMark } from './month-calendar'
import calendar from './month-calendar.module.css'

export async function generateMetadata(): Promise<Metadata> {
  await requirePortalAccess('/kalender')
  return {
    title: 'Kalender Kelas',
    description: 'Peta blok per kelas dan kalender pendidikan SMK SMAK Makassar.',
  }
}

const kindLabel = { lab: 'Blok lab', teori: 'Blok teori', agenda: null }
const dayStatus = {
  conflict: 'Bentrok — blok lab',
  unknown: 'Belum bisa dipastikan',
  clear: 'Tidak bentrok menurut jadwal',
}
const exampleNotice = 'Contoh dari jadwal Gasal — jadwal resmi Genap belum terbit.'

function DateRange({ start, end }: { start: string; end: string }) {
  return (
    <>
      <time dateTime={start}>{formatCalendarDate(start)}</time>
      {end !== start && <> – <time dateTime={end}>{formatCalendarDate(end)}</time></>}
    </>
  )
}

type DateWindow = { start: string; end: string }
type Disagreement = ReturnType<typeof scheduleDisagreements>[number]

const includesDay = (range: DateWindow, day: string) => range.start <= day && day <= range.end

function SourceWarning({ range }: { range: Disagreement }) {
  const dates = range.start === range.end ? formatCalendarDate(range.start) : formatCalendarRange(range.start, range.end)
  return (
    <p className={styles.warning}>
      <strong>Kedua sumber berbeda pada {dates}.</strong>{' '}
      Peta blok {range.blockLabel ? `mencatat ${range.blockLabel.toLocaleLowerCase('id-ID')}` : 'mencatat kegiatan kelas'}; kalender pendidikan mencatat libur semester. Jadwal belum bisa dipastikan. Konfirmasikan ke sekolah.
    </p>
  )
}

export default async function CalendarPage({ searchParams }: PageProps<'/kalender'>) {
  await requirePortalAccess('/kalender')
  const query = await searchParams
  if (!blockSource) {
    return (
      <main id="konten" tabIndex={-1} className={`${site.container} ${calendar.page}`}>
        <header className={`${site.intro} ${calendar.intro}`}>
          <h1>Kalender Kelas</h1>
          <p className={site.lead}>{scheduleUnavailableReason}</p>
        </header>
      </main>
    )
  }

  const semester = query.semester === 'genap' ? 'genap' : 'gasal'
  const example = semester === 'genap'
  const invalidSemester = query.semester !== undefined && query.semester !== 'gasal' && query.semester !== 'genap'
  const semesterName = example ? 'Genap' : 'Gasal'
  const resultSemester = example ? 'Genap (contoh)' : 'Gasal'
  const schedule = getClassSchedule(query.kelas)
  const invalidGroup = Boolean(query.kelas) && !schedule
  const groupName = schedule ? `${schedule.grade} ${schedule.group}` : undefined
  const today = schoolDay()
  const current = example ? undefined : blockAt(schedule, today)
  const events = agendaFor(semester, schedule)
  const eventsByMonth = new Map<string, typeof events>()
  for (const event of events.toSorted((a, b) => a.start.localeCompare(b.start))) {
    const month = event.start.slice(0, 7)
    const monthEvents = eventsByMonth.get(month)
    if (monthEvents) monthEvents.push(event)
    else eventsByMonth.set(month, [event])
  }
  const disagreements = scheduleDisagreements(semester, schedule)
  const todayDisagreements = disagreements.filter(range => includesDay(range, today))
  const term = semesterRange(semester)
  const periods = calendarBlockPeriods(semester, schedule)
  const previousSemester = query['semester-tampilan']
  const changedSemester = (previousSemester === 'gasal' || previousSemester === 'genap') && previousSemester !== semester
  const view = term ? monthView(term, today,
    changedSemester ? undefined : query.bulan, changedSemester ? undefined : query.tanggal) : undefined
  const filterError = invalidGroup || invalidSemester
  const day = view?.selected
  const dayBlock = day ? periods.find(period => includesDay(period, day)) : undefined
  const dayEvents = day ? events.filter(event => includesDay(event, day)) : []
  const dayDisagreements = day ? disagreements.filter(range => includesDay(range, day)) : []
  const dayCheck = !example && schedule && day ? checkAttendance(schedule, [{ date: day }]).dates[0] : undefined
  const todayInTerm = term && includesDay(term, today)
  const todayCoverage = !todayInTerm ? `di luar periode ${semesterName}.`
    : example ? 'jadwal Genap di sini hanya contoh.'
      : !schedule ? 'pilih kelompok untuk melihat blok kelas hari ini.'
        : 'di luar cakupan peta blok kelompok ini.'

  function markFor(date: string): CalendarMark | undefined {
    if (!example && schedule) {
      const { status } = date === day && dayCheck ? dayCheck : checkAttendance(schedule, [{ date }]).dates[0]
      return status === 'conflict' ? 'lab' : status === 'unknown' ? 'uncertain' : 'note'
    }
    if (disagreements.some(range => includesDay(range, date))) return 'uncertain'
    if (periods.some(period => includesDay(period, date)) || events.some(event => includesDay(event, date))) return 'note'
  }

  function noteFor(date: string, mark: CalendarMark) {
    const agenda = events.filter(event => includesDay(event, date))
    const agendaLabels = [...new Set(agenda.map(event => event.label))]
    const period = periods.find(period => includesDay(period, date))
    const hasDisagreement = disagreements.some(range => includesDay(range, date))
    if (!period && agenda.length === 0 && !hasDisagreement) return
    if (mark === 'lab') return { label: 'Blok lab', mark, agendaLabels, labBlockStart: period?.start }
    if (mark === 'uncertain') {
      const actionable = Boolean(period || hasDisagreement || agenda.some(event => event.exams))
      return { label: 'Jadwal belum pasti', mark, actionable, agendaLabels }
    }
    const kind = period && blockKind(period)
    const label = (kind && kindLabel[kind]) ?? agendaLabels[0] ?? period?.label ?? 'Catatan jadwal'
    return {
      label,
      mark: 'note' as const,
      actionable: kind === 'teori',
      agendaLabels: agendaLabels.filter(eventLabel => eventLabel !== label),
    }
  }

  function calendarHref(query: Record<string, string>, target: string) {
    const params = new URLSearchParams({ ...(schedule && { kelas: schedule.id }), semester, ...query })
    return `/kalender?${params}#${target}`
  }

  return (
    <main id="konten" tabIndex={-1} className={`${site.container} ${calendar.page}`}>
      <header className={`${site.intro} ${calendar.intro}`}>
        <h1>Kalender Kelas</h1>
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
              <option value="genap">Genap (contoh)</option>
            </select>
          </div>
          {view && (
            <>
              <input type="hidden" name="semester-tampilan" value={semester} />
              <input type="hidden" name="bulan" value={view.month} />
              {day && <input type="hidden" name="tanggal" value={day} />}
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
            <a className={site.textLink} href={calendarHref({ semester: 'gasal' }, 'jadwal')}>Kembali ke Gasal</a>
          </div>
        )}
        {day !== today && (
          !example && (current || todayDisagreements.length > 0) ? (
            <div className={styles.notice}>
              <p className={styles.source}>Hari ini · <time dateTime={today}>{formatCalendarDate(today)}</time> · WITA</p>
              {current && <p><strong>Peta blok kelas:</strong> {current.block && `${current.block} · `}{current.label}</p>}
              {todayDisagreements.map((range, index) => <SourceWarning key={index} range={range} />)}
            </div>
          ) : (
            <p className={styles.note}><strong>Hari ini · <time dateTime={today}>{formatCalendarDate(today)}</time> · WITA</strong> — {todayCoverage}</p>
          )
        )}
        {!example && term && (
          <p className={styles.note}>
            Periode Gasal: <DateRange start={term.start} end={term.end} />. Sumber peta blok: {blockSource.file} · {blockSource.sheet} · edisi {blockSource.version}.
          </p>
        )}
        {term && view && (
          <MonthCalendar view={view} term={term} today={today} href={calendarHref} example={example} markFor={markFor} noteFor={noteFor}
            dayStatus={dayCheck?.status ?? (dayDisagreements.length ? 'unknown' : undefined)}
            dayStatusLabel={dayCheck ? dayStatus[dayCheck.status] : dayDisagreements.length ? dayStatus.unknown : undefined}>
            {day ? (
              <>
                {example && <p className={calendar.exampleNote}>{exampleNotice}</p>}
                {dayCheck ? (
                  <div className={calendar.dayReason}>
                    <p>{dayCheck.reason}{dayCheck.status === 'clear' && ' Bukan izin resmi sekolah.'}{dayCheck.status === 'unknown' && ' Konfirmasikan ke sekolah.'}</p>
                  </div>
                ) : dayDisagreements.map((range, index) => <SourceWarning key={index} range={range} />)}
                <div className={calendar.agendaGroup}>
                  <h4>{example ? 'Contoh blok kelas' : 'Peta blok kelas'}</h4>
                  <p>
                    {dayBlock ? [dayBlock.block, kindLabel[blockKind(dayBlock)], dayBlock.label].filter(Boolean).join(' · ')
                      : !groupName ? 'Pilih kelompok untuk melihat blok pada tanggal ini.'
                        : example ? 'Tidak ada contoh blok pada tanggal ini. Tanggal kosong tidak berarti libur.' : 'Tidak ada blok yang tercatat pada tanggal ini.'}
                  </p>
                </div>
                <div className={calendar.agendaGroup}>
                  <h4>Agenda sekolah</h4>
                  {dayEvents.length ? <ul>{dayEvents.map((event, index) => <li key={index}>{event.label}</li>)}</ul>
                    : <p>{events.length ? 'Tidak ada agenda yang tercatat pada tanggal ini.' : `Agenda ${semesterName} belum tersedia di KATALIS.`}</p>}
                </div>
              </>
            ) : <p className={styles.note}>Pilih tanggal untuk melihat {example ? 'contoh blok' : 'blok dan agenda yang tercatat'}.</p>}
          </MonthCalendar>
        )}
        {schedule && periods.length > 0 && (
          <>
            <a className={`${site.textLink} ${styles.jumpLink}`} href="#agenda-sekolah">Ke agenda sekolah</a>
            <h3>{example ? 'Daftar contoh blok' : 'Daftar blok'}</h3>
            {example && (
              <p className={styles.note}>Sumber contoh: {blockSource.file} · {blockSource.sheet} · edisi {blockSource.version}.</p>
            )}
            <ol className={styles.rows} role="list">
              {periods.map(period => {
                const caption = [period.block, kindLabel[blockKind(period)], period === current ? 'Hari ini' : null].filter(Boolean).join(' · ')
                return (
                  <li className={styles.row} key={period.start}>
                    <p className={styles.date}><DateRange start={period.start} end={period.end} /></p>
                    <div>
                      <p className={styles.rowTitle}>{period.label}</p>
                      {caption && <p className={styles.note}>{caption}</p>}
                      {disagreements.filter(range => range.start <= period.end && period.start <= range.end).map((range, index) => (
                        <SourceWarning key={index} range={range} />
                      ))}
                    </div>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </section>

      <section className={styles.section} aria-labelledby={eventsByMonth.size ? 'judul-agenda-sekolah' : 'agenda-sekolah'}>
        {eventsByMonth.size ? (
          <>
            <h2 id="judul-agenda-sekolah" className={calendar.visuallyHidden}>Agenda sekolah · {semesterName}</h2>
            <details className={calendar.schoolAgenda}>
              <summary id="agenda-sekolah">
                <span>
                  <span className={calendar.agendaTitle}>Agenda sekolah · {semesterName}</span>
                  <span className={`${styles.note} ${calendar.agendaCaption}`}>
                    {groupName ? `Menampilkan agenda umum dan agenda untuk ${groupName}.` : 'Menampilkan agenda umum dan agenda semua tingkat.'}
                  </span>
                </span>
                <PortalIcon name="chevronRight" className={calendar.agendaChevron} />
              </summary>
              {[...eventsByMonth].map(([month, monthEvents]) => (
                <details className={calendar.agendaMonth} key={month}>
                  <summary>
                    {formatCalendarMonth(month)}
                    <PortalIcon name="chevronRight" className={calendar.agendaChevron} />
                  </summary>
                  <ol className={`${styles.rows} ${calendar.agendaRows}`} role="list">
                    {monthEvents.map(event => (
                      <li className={styles.row} key={`${event.start}-${event.end}-${event.label}`}>
                        <p className={styles.date}><DateRange start={event.start} end={event.end} /></p>
                        <div>
                          <p className={styles.rowTitle}>{event.label}</p>
                          {disagreements.filter(range => range.event === event).map((range, index) => <SourceWarning key={index} range={range} />)}
                        </div>
                      </li>
                    ))}
                  </ol>
                </details>
              ))}
            </details>
          </>
        ) : (
          <>
            <h2 id="agenda-sekolah" tabIndex={-1}>Agenda sekolah · {semesterName}</h2>
            <p className={styles.note}>Agenda {semesterName} belum tersedia di KATALIS.</p>
          </>
        )}
      </section>
    </main>
  )
}
