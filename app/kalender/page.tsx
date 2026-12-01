import type { Metadata } from 'next'
import { formatCalendarDate } from '../../lib/calendar-date'
import { academicSource, agendaFor, blockAt, blockKind, blockSource, classGroups, getClassSchedule, scheduleUnavailableReason, schoolDay } from '../../lib/school-schedule'
import { ClassScheduleForm } from '../class-schedule-form'
import styles from '../school-schedule.module.css'
import site from '../site.module.css'

export const metadata: Metadata = {
  title: 'Kalender Kelas',
  description: 'Peta blok per kelas dan kalender pendidikan SMK SMAK Makassar.',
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

export default async function CalendarPage({ searchParams }: PageProps<'/kalender'>) {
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

  const query = await searchParams
  const semester = query.semester === 'genap' ? 'genap' : 'gasal'
  const schedule = getClassSchedule(query.kelas)
  const groupName = schedule ? `${schedule.grade} ${schedule.group}` : undefined
  const today = schoolDay()
  const current = semester === 'gasal' ? blockAt(schedule, today) : undefined
  const events = agendaFor(semester, schedule)

  return (
    <main id="konten" tabIndex={-1} className={`${site.container} ${site.main} ${styles.page}`}>
      <header className={site.intro}>
        <p className={site.kicker}>Tahun ajaran {blockSource.year}</p>
        <h1>Kalender Kelas</h1>
        <p className={site.lead}>Lihat jadwal blok kelompokmu dan agenda sekolah SMK SMAK Makassar.</p>
      </header>

      <search aria-label="Pilih kelompok dan semester">
        <ClassScheduleForm
          action="/kalender#jadwal" group={schedule?.id} semester={semester}
          invalidGroup={Boolean(query.kelas) && !schedule} label="Tampilkan jadwal"
        />
      </search>

      <section className={styles.section} aria-labelledby="jadwal">
        <h2 id="jadwal" tabIndex={-1}>{groupName ? `Jadwal ${groupName}` : 'Jadwal blok per kelas'}</h2>
        {semester === 'genap' ? (
          <p className={styles.notice}>Peta blok per kelas semester genap belum tersedia.</p>
        ) : schedule ? (
          <>
            <div className={styles.notice}>
              <p className={site.kicker}>Hari ini · <time dateTime={today}>{formatCalendarDate(today)}</time> · WITA</p>
              <p>{current ? <strong>{current.block ? `${current.block} · ` : ''}{current.label}</strong> : 'Tanggal hari ini tidak tercakup dalam peta blok gasal kelompok ini.'}</p>
            </div>
            <p className={styles.note}>
              Sumber blok gasal: {blockSource.file} · {blockSource.sheet} · edisi {blockSource.version}.
              Bandingkan dengan agenda sekolah jika jadwal berbeda.
            </p>
            <ol className={styles.rows} role="list">
              {schedule.periods.map(period => {
                const caption = [period.block, kindLabel[blockKind(period)], period === current ? 'Hari ini' : null].filter(Boolean).join(' · ')
                return (
                  <li className={styles.row} key={period.start}>
                    <p className={styles.date}><DateRange start={period.start} end={period.end} /></p>
                    <div>
                      <p className={styles.rowTitle}>{period.label}</p>
                      {caption && <p className={styles.note}>{caption}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </>
        ) : (
          <p className={styles.note}>Pilih salah satu dari {classGroups.reduce((total, { groups }) => total + groups.length, 0)} kelompok untuk melihat jadwal blok gasal.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="agenda-sekolah">
        <h2 id="agenda-sekolah">Agenda sekolah · {semester === 'gasal' ? 'Gasal' : 'Genap'}</h2>
        {events.length ? (
          <>
            <p className={styles.note}>
              Sumber: {academicSource} (halaman 1). {groupName ? `Menampilkan agenda umum dan agenda untuk ${groupName}.` : 'Menampilkan agenda umum dan agenda semua tingkat.'}
            </p>
            <ol className={styles.rows} role="list">
              {events.map(event => (
                <li className={styles.row} key={`${event.start}-${event.label}`}>
                  <p className={styles.date}><DateRange start={event.start} end={event.end} /></p>
                  <p className={styles.rowTitle}>{event.label}</p>
                </li>
              ))}
            </ol>
          </>
        ) : <p className={styles.note}>Agenda semester ini belum tersedia di situs ini.</p>}
      </section>
    </main>
  )
}
