import type { ReactNode } from 'react'
import { formatCalendarDate, formatCalendarMonth, monthView } from '../../lib/calendar-date'
import styles from './month-calendar.module.css'

const weekdays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const shortWeekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const marks = { lab: 'Bentrok — blok lab', uncertain: 'Belum bisa dipastikan', note: 'Catatan jadwal' }
const legendLabels = { lab: 'Bentrok dengan blok lab', uncertain: 'Jadwal belum pasti', note: 'Ada catatan jadwal' }
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export type CalendarMark = keyof typeof marks
type CalendarNote = {
  label: string
  mark: CalendarMark
  actionable: boolean
  caption: string
  periodStart: string
  reason?: string
  sourcesDisagree: boolean
}
type ScheduleRow = CalendarNote & { start: string; end: string }

type Props = {
  view: ReturnType<typeof monthView>
  term: { start: string; end: string }
  today: string
  example?: boolean
  href: (query: { bulan?: string; tanggal?: string }, target: string) => string
  markFor: (date: string) => CalendarMark | undefined
  noteFor: (date: string, mark: CalendarMark) => CalendarNote | undefined
  dayStatus?: 'conflict' | 'unknown' | 'clear'
  dayStatusLabel?: string
  children: ReactNode
}

export function MonthCalendar({ view, term, today, example, href, markFor, noteFor, dayStatus, dayStatusLabel, children }: Props) {
  const { month, weeks, previous, next, selected } = view
  const canJumpToday = term.start <= today && today <= term.end && today !== selected
  const legend: CalendarMark[] = example ? ['note'] : ['lab', 'uncertain', 'note']
  const markers = new Map<string, CalendarMark>()
  const notes: ScheduleRow[] = []
  let previousRow: ScheduleRow | undefined
  for (const date of weeks.flat()) {
    if (!date || date < term.start || date > term.end) continue
    const mark = markFor(date)
    if (mark) markers.set(date, mark)
    const note = mark && noteFor(date, mark)
    if (!note) {
      previousRow = undefined
      continue
    }
    // Keep distinct reasons separate, even when they fall in the same block.
    if (previousRow && note.periodStart === previousRow.periodStart && note.mark === previousRow.mark &&
      note.reason === previousRow.reason && note.sourcesDisagree === previousRow.sourcesDisagree) {
      previousRow.end = date
      continue
    }
    const row = { ...note, start: date, end: date }
    notes.push(row)
    previousRow = row
  }

  function dateLabel(date: string, mark?: CalendarMark) {
    return [formatCalendarDate(date), date === today ? 'Hari ini' : null, mark ? marks[mark] : null].filter(Boolean).join(' · ')
  }

  return (
    <div className={styles.layout}>
      <section className={styles.month}>
        <nav className={styles.toolbar} aria-label="Navigasi bulan kalender">
          <h3 id="bulan-kalender" tabIndex={-1}>{formatCalendarMonth(month)}</h3>
          {previous ? <MonthLink month={previous} direction="previous" href={href({ bulan: previous }, 'bulan-kalender')} /> : <span />}
          {next ? <MonthLink month={next} direction="next" href={href({ bulan: next }, 'bulan-kalender')} /> : <span />}
        </nav>
        {(notes.length > 0 || canJumpToday) && (
          <div className={styles.monthLinks}>
            {notes.length > 0 && <a href="#daftar-tanggal"><Chevron />Ke jadwal kelas bulan ini</a>}
            {canJumpToday && <a href={href({ tanggal: today }, 'rincian-tanggal')}>Ke hari ini</a>}
          </div>
        )}
        <table className={styles.table} aria-labelledby="bulan-kalender">
          <thead>
            <tr>{weekdays.map((day, i) => <th key={day} scope="col" aria-label={day}>{shortWeekdays[i]}</th>)}</tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((day, column) => {
                  if (!day) return <td key={column} />
                  if (day < term.start || day > term.end) return <td key={column}><time dateTime={day} className={styles.outside}>{Number(day.slice(-2))}</time></td>
                  const mark = markers.get(day)
                  return (
                    <td key={day}>
                      <a className={styles.day} href={href({ tanggal: day }, 'rincian-tanggal')} aria-label={dateLabel(day, mark)}
                        aria-current={day === selected ? 'true' : undefined} data-today={day === today || undefined} data-tone={mark}>
                        <time dateTime={day}>{Number(day.slice(-2))}</time>
                        <span className={styles.markerSlot}>{mark && <Marker mark={mark} />}</span>
                      </a>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className={styles.legend} role="list" aria-label="Penanda kalender">
          {legend.map(mark => <li key={mark} data-mark={mark}><Marker mark={mark} />{legendLabels[mark]}</li>)}
        </ul>
      </section>
      <div className={styles.side}>
        <section className={styles.dayDetail} data-status={dayStatus} aria-labelledby="rincian-tanggal">
          <h3 id="rincian-tanggal" tabIndex={-1}>
            {selected ? <time dateTime={selected}>{formatCalendarDate(selected)}</time> : 'Rincian tanggal'}
            {selected === today && ' · Hari ini (WITA)'}
            {dayStatusLabel && ` · ${dayStatusLabel}`}
          </h3>
          {children}
        </section>
        {notes.length > 0 && (
          <details className={styles.dateList} open>
            <summary id="daftar-tanggal">
              <span><strong>{example ? 'Contoh jadwal kelas bulan ini' : 'Jadwal kelas bulan ini'}</strong><small>{formatCalendarMonth(month)}</small></span>
              <Chevron />
            </summary>
            <p className={styles.dateListCaption}>Rentang kegiatan kelompok, termasuk blok lab dan teori.</p>
            <ul role="list">
              {notes.map(({ start, end, mark, label, actionable, caption, sourcesDisagree }) => {
                const isRange = start !== end
                const dateInRange = selected && start <= selected && selected <= end ? selected : undefined
                const dateTile = (
                  <span className={styles.dateTile} data-mark={mark}>
                    {isRange ? shortDate.formatRange(new Date(start), new Date(end)) : <time dateTime={start}>{shortDate.format(new Date(start))}</time>}
                    <Marker mark={mark} />
                  </span>
                )
                const rowLabel = (
                  <span className={styles.dateListLabel}>
                    {label}
                    {caption && <small>{caption}</small>}
                    {mark === 'lab' && <small className={styles.conflictLabel}>Bentrok</small>}
                    {sourcesDisagree && <small className={styles.sourceConflict}>Kedua sumber berbeda</small>}
                    {actionable && <small className={styles.noteLink}>Lihat catatan</small>}
                  </span>
                )
                return (
                  <li key={start}>
                    {actionable ? (
                      <a className={styles.dateRow} href={href({ tanggal: dateInRange ?? start }, 'rincian-tanggal')}
                        aria-current={dateInRange ? 'true' : undefined}>
                        {dateTile}
                        {rowLabel}
                      </a>
                    ) : (
                      <div className={styles.dateRow}>
                        {dateTile}
                        {rowLabel}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}

function Marker({ mark }: { mark: CalendarMark }) {
  return (
    <span className={styles.marker} data-mark={mark} aria-hidden="true">
      {mark === 'lab' ? (
        <svg width="27" height="9" viewBox="0 0 27 9" fill="none">
          <path d="M2 7c6-2.3 14-3.5 23-4.3" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      ) : mark === 'uncertain' ? '?' : null}
    </span>
  )
}

function Chevron() {
  return <svg className={styles.chevron} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

function MonthLink({ month, direction, href }: { month: string; direction: 'previous' | 'next'; href: string }) {
  return (
    <a className={styles.monthLink} href={href} aria-label={`${direction === 'previous' ? 'Bulan sebelumnya' : 'Bulan berikutnya'}: ${formatCalendarMonth(month)}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" width="20" height="20">
        <path d={direction === 'previous' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  )
}
