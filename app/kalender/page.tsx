import type { Metadata } from 'next'
import { formatCalendarDate, formatCalendarRange, monthView } from '../../lib/calendar-date'
import { academicSource, agendaFor, blockAt, blockKind, blockSource, calendarBlockPeriods, getClassSchedule, scheduleDisagreements, scheduleUnavailableReason, schoolDay, semesterRange } from '../../lib/school-schedule'
import { requirePortalAccess } from '../../lib/student-portal'
import { ClassScheduleForm } from '../class-schedule-form'
import styles from '../school-schedule.module.css'
import site from '../site.module.css'
import { MonthCalendar } from './month-calendar'

export async function generateMetadata(): Promise<Metadata> {
  await requirePortalAccess('/kalender')
  return {
    title: 'Kalender Kelas',
    description: 'Peta blok per kelas dan kalender pendidikan SMK SMAK Makassar.',
  }
}

const kindLabel = { lab: 'Blok lab', teori: 'Blok teori', agenda: null }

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
      <main id="konten" tabIndex={-1} className={`${site.container} ${site.main} ${styles.page}`}>
        <header className={site.intro}>
          <h1>Kalender Kelas</h1>
          <p className={site.lead}>{scheduleUnavailableReason}</p>
        </header>
      </main>
    )
  }

  const semester = query.semester === 'genap' ? 'genap' : 'gasal'
  const invalidSemester = query.semester !== undefined && query.semester !== 'gasal' && query.semester !== 'genap'
  const semesterName = semester === 'gasal' ? 'Gasal' : 'Genap'
  const schedule = getClassSchedule(query.kelas)
  const invalidGroup = Boolean(query.kelas) && !schedule
  const groupName = schedule ? `${schedule.grade} ${schedule.group}` : undefined
  const today = schoolDay()
  const current = semester === 'gasal' ? blockAt(schedule, today) : undefined
  const events = agendaFor(semester, schedule)
  const disagreements = scheduleDisagreements(semester, schedule)
  const todayDisagreements = disagreements.filter(range => includesDay(range, today))
  const term = semesterRange(semester)
  const periods = calendarBlockPeriods(semester, schedule)
  const previousSemester = query['semester-tampilan']
  const changedSemester = (previousSemester === 'gasal' || previousSemester === 'genap') && previousSemester !== semester
  const requestedView = term ? monthView(term, today,
    changedSemester ? undefined : query.bulan, changedSemester ? undefined : query.tanggal) : undefined
  const view = requestedView
  const filterError = invalidGroup || invalidSemester
  const day = view?.selected
  const dayBlock = day ? periods.find(period => includesDay(period, day)) : undefined
  const dayEvents = day ? events.filter(event => includesDay(event, day)) : []
  const dayDisagreements = day ? disagreements.filter(range => includesDay(range, day)) : []

  function calendarHref(query: Record<string, string>, target: string) {
    const params = new URLSearchParams({ ...(schedule && { kelas: schedule.id }), semester, ...query })
    return `/kalender?${params}#${target}`
  }

  return (
    <main id="konten" tabIndex={-1} className={`${site.container} ${site.main} ${styles.page}`}>
      <header className={site.intro}>
        <h1>Kalender Kelas</h1>
        <p className={site.lead}>Jadwal blok dan agenda SMK SMAK Makassar · {blockSource.year}.</p>
      </header>

      <search aria-label="Pilih kelompok dan semester" className={styles.search}>
        <p id="panduan-pilihan" className={styles.note}>
          Pilih kelompok untuk melihat jadwal blok. Tanpa kelompok, agenda mencakup semua tingkat. Tekan Tampilkan jadwal untuk menerapkan pilihan.
        </p>
        {filterError && (
          <div id="jadwal" tabIndex={-1} className={styles.error}>
            {invalidGroup && <p id="kesalahan-kelompok">Kelompok tidak ditemukan. Pilih dari daftar.</p>}
            {invalidSemester && <p id="kesalahan-semester">Semester tidak dikenal. Tampilan menggunakan Gasal; pilih semester dari daftar.</p>}
          </div>
        )}
        <ClassScheduleForm
          action="/kalender#jadwal" group={schedule?.id} semester={semester}
          errorId={invalidGroup ? 'kesalahan-kelompok' : undefined}
          semesterErrorId={invalidSemester ? 'kesalahan-semester' : undefined}
          calendarPosition={view ? { month: view.month, date: day } : undefined} label="Tampilkan jadwal"
        />
      </search>

      <section className={styles.section} aria-labelledby={filterError ? 'judul-jadwal' : 'jadwal'}>
        <h2 id={filterError ? 'judul-jadwal' : 'jadwal'} tabIndex={-1}>
          {groupName ? `Kalender ${groupName} · ${semesterName}` : `Kalender ${semesterName} · Tanpa kelompok`}
        </h2>
        {requestedView?.invalidQuery && (
          <div className={styles.notice}>
            <p>Bulan atau tanggal di tautan tidak valid untuk semester {semesterName}.</p>
            <a className={site.textLink} href={calendarHref({}, 'jadwal')}>Buka tampilan awal {semesterName}</a>
          </div>
        )}
        {semester === 'genap' && (
          <div className={styles.notice}>
            <p><strong>Contoh dari jadwal Gasal — jadwal resmi Genap belum terbit.</strong></p>
            <p>Pola blok lab dan teori Gasal digeser ke awal Genap. Tanggal kosong tidak berarti libur. Contoh ini tidak dipakai untuk cek bentrok lomba.</p>
            <a className={site.textLink} href={calendarHref({ semester: 'gasal' }, 'jadwal')}>Tampilkan Gasal</a>
          </div>
        )}
        {semester === 'gasal' && (schedule || todayDisagreements.length > 0) && (
          <div className={styles.notice}>
            <p className={styles.source}>Hari ini · <time dateTime={today}>{formatCalendarDate(today)}</time> · WITA</p>
            {schedule && <p>{current ? <><strong>Peta blok kelas:</strong> {current.block && `${current.block} · `}{current.label}</> : 'Tanggal hari ini tidak tercakup dalam peta blok gasal kelompok ini.'}</p>}
            {todayDisagreements.map((range, index) => <SourceWarning key={index} range={range} />)}
          </div>
        )}
        {term && view && (
          <MonthCalendar view={view} term={term} today={today} href={calendarHref} example={semester === 'genap'} markFor={date => {
            const block = periods.find(period => includesDay(period, date))
            return [
              ...(block && blockKind(block) === 'lab' ? ['lab' as const] : []),
              ...(events.some(event => includesDay(event, date)) ? ['school' as const] : []),
              ...(disagreements.some(range => includesDay(range, date)) ? ['uncertain' as const] : []),
            ]
          }}>
            {day ? (
              <>
                {dayDisagreements.map((range, index) => <SourceWarning key={index} range={range} />)}
                <div>
                  <h4 className={styles.rowTitle}>{semester === 'genap' ? 'Contoh blok kelas' : 'Peta blok kelas'}</h4>
                  <p className={styles.note}>
                    {dayBlock ? [dayBlock.block, kindLabel[blockKind(dayBlock)], dayBlock.label].filter(Boolean).join(' · ')
                      : !groupName ? 'Pilih kelompok untuk melihat blok pada tanggal ini.'
                        : semester === 'genap' ? 'Tidak ada contoh blok pada tanggal ini.' : 'Peta blok kelompok ini tidak mencakup tanggal tersebut.'}
                  </p>
                </div>
                <div>
                  <h4 className={styles.rowTitle}>Agenda sekolah</h4>
                  {dayEvents.length ? <ul className={styles.dayEvents}>{dayEvents.map((event, index) => <li key={index}>{event.label}</li>)}</ul>
                    : <p className={styles.note}>{events.length ? 'Tidak ada agenda yang tercatat pada tanggal ini.' : `Agenda ${semesterName} belum tersedia di KATALIS.`}</p>}
                </div>
              </>
            ) : <p className={styles.note}>Pilih tanggal untuk melihat {semester === 'genap' ? 'contoh blok' : 'blok dan agenda yang tercatat'}.</p>}
          </MonthCalendar>
        )}
        {schedule && periods.length > 0 && (
          <>
            <a className={`${site.textLink} ${styles.jumpLink}`} href="#agenda-sekolah">Ke agenda sekolah</a>
            <h3>{semester === 'genap' ? 'Daftar contoh blok' : 'Daftar blok'}</h3>
            <p className={styles.note}>
              Sumber blok gasal: {blockSource.file} · {blockSource.sheet} · edisi {blockSource.version}.
            </p>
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

      <section className={styles.section} aria-labelledby="agenda-sekolah">
        <h2 id="agenda-sekolah" tabIndex={-1}>Agenda sekolah · {semesterName}</h2>
        {events.length ? (
          <>
            <p className={styles.note}>
              Sumber: {academicSource} (halaman 1). {groupName ? `Menampilkan agenda umum dan agenda untuk ${groupName}.` : 'Menampilkan agenda umum dan agenda semua tingkat.'}
            </p>
            <ol className={styles.rows} role="list">
              {events.map(event => (
                <li className={styles.row} key={`${event.start}-${event.label}`}>
                  <p className={styles.date}><DateRange start={event.start} end={event.end} /></p>
                  <div>
                    <p className={styles.rowTitle}>{event.label}</p>
                    {disagreements.filter(range => range.event === event).map((range, index) => <SourceWarning key={index} range={range} />)}
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : <p className={styles.note}>Agenda {semesterName} belum tersedia di KATALIS.</p>}
      </section>
    </main>
  )
}
