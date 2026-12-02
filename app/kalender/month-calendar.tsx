import type { ReactNode } from 'react'
import { formatCalendarDate, formatCalendarMonth, monthView } from '../../lib/calendar-date'
import styles from './month-calendar.module.css'

const weekdays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const shortWeekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const marks = { lab: 'Blok lab', school: 'Agenda sekolah', uncertain: 'Sumber berbeda' }
type Mark = keyof typeof marks

type Props = {
  view: ReturnType<typeof monthView>
  term: { start: string; end: string }
  today: string
  example?: boolean
  href: (query: { bulan?: string; tanggal?: string }, target: string) => string
  markFor: (date: string) => Mark[]
  children: ReactNode
}

export function MonthCalendar({ view, term, today, example, href, markFor, children }: Props) {
  const { month, weeks, previous, next, selected } = view
  const canJumpToday = term.start <= today && today <= term.end && today !== selected
  const markLabels = example ? { ...marks, lab: 'Contoh blok lab' } : marks

  return (
    <div className={styles.layout}>
      <section className={styles.month} aria-labelledby="bulan-kalender">
        <nav className={styles.toolbar} aria-label="Navigasi bulan kalender">
          {previous ? <MonthLink month={previous} direction="previous" href={href({ bulan: previous }, 'bulan-kalender')} /> : <span />}
          <h3 id="bulan-kalender" tabIndex={-1}>{formatCalendarMonth(month)}</h3>
          {next ? <MonthLink month={next} direction="next" href={href({ bulan: next }, 'bulan-kalender')} /> : <span />}
        </nav>
        <table className={styles.table} aria-labelledby="bulan-kalender">
          <thead>
            <tr>{weekdays.map((day, i) => <th key={day} scope="col" aria-label={day}>{shortWeekdays[i]}</th>)}</tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((day, column) => {
                  if (!day) return <td key={column} />
                  if (day < term.start || day > term.end) return <td key={column}><span className={styles.outside}>{Number(day.slice(-2))}</span></td>
                  const markers = markFor(day)
                   const label = [formatCalendarDate(day), day === today ? 'Hari ini' : null, ...markers.map(mark => markLabels[mark])].filter(Boolean).join(' · ')
                  return (
                    <td key={day}>
                      <a className={styles.day} href={href({ tanggal: day }, 'rincian-tanggal')} aria-label={label}
                        aria-current={day === selected ? 'true' : undefined} data-today={day === today || undefined}>
                        <time dateTime={day}>{Number(day.slice(-2))}</time>
                        <span aria-hidden="true" className={styles.markers}>
                          {markers.map(mark => <span key={mark} className={styles.marker} data-mark={mark} />)}
                        </span>
                      </a>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className={styles.monthFooter}>
          <ul className={styles.legend} role="list" aria-label="Penanda kalender">
             {(Object.keys(markLabels) as Mark[]).filter(mark => !example || mark !== 'uncertain').map(mark => (
               <li key={mark}><span aria-hidden="true" className={styles.marker} data-mark={mark} />{markLabels[mark]}</li>
            ))}
          </ul>
          {canJumpToday && <a className={styles.todayLink} href={href({ tanggal: today }, 'rincian-tanggal')}>Ke hari ini</a>}
        </div>
      </section>
      <section className={styles.dayDetail} aria-labelledby="rincian-tanggal">
        <h3 id="rincian-tanggal" tabIndex={-1}>
          {selected ? <time dateTime={selected}>{formatCalendarDate(selected)}</time> : 'Rincian tanggal'}
        </h3>
        {children}
      </section>
    </div>
  )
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
