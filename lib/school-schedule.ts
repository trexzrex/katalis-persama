import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { formatCalendarDate, formatCalendarRange, isCalendarDate } from './calendar-date.ts'

export { isCalendarDate } from './calendar-date.ts'

export type Semester = 'gasal' | 'genap'
type BlockPeriod = { start: string; end: string; label: string; block: string | null }
type ClassSchedule = { id: string; grade: string; group: string; periods: BlockPeriod[] }
type BlockData = { source: string; sheet: string; year: string; grades: { grade: string; groups: ClassSchedule[] }[] }
type DateRange = { start: string; end: string }
type AcademicEvent = {
  start: string
  end: string
  label: string
  exams?: true
  grades?: readonly string[]
  classLetters?: string
}
type AgendaData = {
  source: string
  events: AcademicEvent[]
  blockVersion: string
  semesters: Record<Semester, DateRange>
  missingBlockSchedule: DateRange
  labLabels: string[]
}
type PublishedSchedule = { blocks: BlockData; agenda: AgendaData }

function readLocalData<T>(filename: string): T | undefined {
  if (process.env.NODE_ENV !== 'development' || process.env.VERCEL === '1') return
  try {
    return JSON.parse(readFileSync(join(process.cwd(), 'lib', 'data', filename), 'utf8')) as T
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}

function readPublishedSchedule(): PublishedSchedule | undefined {
  const value = process.env.KATALIS_PUBLISHED_SCHEDULE
  if (process.env.NODE_ENV !== 'production' || !value) return
  if (process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'production') return

  try {
    return JSON.parse(gunzipSync(Buffer.from(value, 'base64'), { maxOutputLength: 256 * 1024 }).toString('utf8'))
  } catch {
    throw new Error('KATALIS_PUBLISHED_SCHEDULE tidak bisa dibaca. Buat ulang paket jadwal sebelum deploy.')
  }
}

const published = readPublishedSchedule()
const blocks = published?.blocks ?? readLocalData<BlockData>('blocks-gasal-2026.json')
const agenda = published?.agenda ?? readLocalData<AgendaData>('academic-agenda-2026.json')
export const classGroups = blocks && agenda ? blocks.grades : []
export const blockSource = blocks && agenda
  ? { file: blocks.source, sheet: blocks.sheet, version: agenda.blockVersion, year: blocks.year }
  : null
export const academicSource = agenda?.source
const academicAgenda = blocks && agenda ? agenda.events : []
export const scheduleUnavailableReason = 'Data jadwal blok per kelas dan agenda sekolah belum tersedia di situs ini.'

const schedulesByGroup = new Map(classGroups.flatMap(({ groups }) => groups.map(group => [group.id, group])))
const firstGasalBlock = [...schedulesByGroup.values()].flatMap(group => group.periods.map(period => period.start)).sort()[0]
const theory = /^T\s*\d+(?:\.\d+)?$/
const labLabels = new Set(agenda?.labLabels)
const makassarDay = new Intl.DateTimeFormat('en', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Makassar',
})

export function schoolDay(now = new Date()) {
  const parts = makassarDay.formatToParts(now)
  const part = (key: Intl.DateTimeFormatPartTypes) => parts.find(({ type }) => type === key)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function getClassSchedule(id?: string | string[]) {
  return typeof id === 'string' ? schedulesByGroup.get(id) : undefined
}

export function blockAt(schedule: ClassSchedule | undefined, date: string) {
  return schedule?.periods.find(period => period.start <= date && date <= period.end)
}

export function calendarBlockPeriods(semester: Semester, schedule?: ClassSchedule): BlockPeriod[] {
  if (!schedule) return []
  if (semester === 'gasal') return schedule.periods
  const term = semesterRange('genap')
  if (!term || !firstGasalBlock) return []

  const gasalStart = new Date(firstGasalBlock)
  gasalStart.setUTCDate(gasalStart.getUTCDate() - (gasalStart.getUTCDay() + 6) % 7)
  const genapStart = new Date(term.start)
  genapStart.setUTCDate(genapStart.getUTCDate() + (8 - genapStart.getUTCDay()) % 7)
  const offset = genapStart.getTime() - gasalStart.getTime()
  const shift = (date: string) => new Date(Date.parse(date) + offset).toISOString().slice(0, 10)

  // Display only: do not carry Gasal holidays, exams or other dated agenda into Genap.
  return schedule.periods.flatMap(period => {
    if (blockKind(period) === 'agenda') return []
    const range = intersect(term, { start: shift(period.start), end: shift(period.end) })
    return range ? [{ ...period, ...range }] : []
  })
}

export function blockKind({ label }: BlockPeriod) {
  if (labLabels.has(label)) return 'lab'
  if (theory.test(label)) return 'teori'
  return 'agenda'
}

function appliesTo(event: AcademicEvent, schedule?: ClassSchedule) {
  return !schedule || (
    (!event.grades || event.grades.includes(schedule.grade)) &&
    (!event.classLetters || event.classLetters.includes(schedule.group[0]))
  )
}

export function agendaFor(semester: Semester, schedule?: ClassSchedule) {
  if (!agenda) return []
  const { start, end } = agenda.semesters[semester]
  return academicAgenda.filter(event => event.start <= end && start <= event.end && appliesTo(event, schedule))
}

export function semesterRange(semester: Semester) {
  return agenda?.semesters[semester]
}

export function semesterForDate(date: string) {
  return (['gasal', 'genap'] as const).find(semester => {
    const term = semesterRange(semester)
    return term && term.start <= date && date <= term.end
  })
}

const isSemesterBreak = (event: AcademicEvent) => event.label.startsWith('Libur semester')

function intersect(left: DateRange, right: DateRange): DateRange | undefined {
  const start = left.start > right.start ? left.start : right.start
  const end = left.end < right.end ? left.end : right.end
  return start <= end ? { start, end } : undefined
}

export function scheduleDisagreements(semester: Semester, schedule?: ClassSchedule) {
  const term = semesterRange(semester)
  if (semester !== 'gasal' || !term) return []
  const groups = schedule ? [schedule] : [...schedulesByGroup.values()]
  return agendaFor(semester, schedule).filter(isSemesterBreak).flatMap(event => {
    const window = intersect(term, event)
    if (!window || groups.length === 0) return []
    // The unfiltered view only shows disagreements shared by every group.
    let shared: (DateRange & { blockLabel?: string })[] = [window]
    for (const group of groups) {
      if (!appliesTo(event, group)) return []
      shared = shared.flatMap(range => group.periods.flatMap(period => {
        const overlap = period.label !== 'LIBUR SEMESTER' && intersect(range, period)
        if (!overlap) return []
        const blockLabel = range === window || range.blockLabel === period.label ? period.label : undefined
        return [{ ...overlap, blockLabel }]
      }))
      if (!shared.length) break
    }
    return shared.map(range => ({ ...range, event }))
  })
}

type Status = 'conflict' | 'unknown' | 'clear'
type DayCheck = { status: Status; reason: string }

function unknown(reason: string): DayCheck {
  return { status: 'unknown', reason }
}

function includesExamWeek(date: string, friday: string) {
  const monday = new Date(friday)
  monday.setUTCDate(monday.getUTCDate() - 4)
  return monday.toISOString().slice(0, 10) <= date && date <= friday
}

function checkDay(schedule: ClassSchedule | undefined, date: string | null): DayCheck {
  if (!date) return unknown('Tanggal wajib hadir belum diumumkan.')
  if (!isCalendarDate(date)) return unknown('Tanggal wajib hadir tidak valid.')
  if (!blockSource || !agenda) return unknown(scheduleUnavailableReason)
  if (!schedule) return unknown('Kelompok kelas belum dipilih atau tidak tersedia.')

  const missing = agenda.missingBlockSchedule
  if (missing.start <= date && date <= missing.end) {
    return unknown('Jadwal blok per kelas semester genap belum terbit. Kalender pendidikan hanya memuat agenda sekolah, tanpa jadwal kelompokmu.')
  }

  const period = blockAt(schedule, date)
  if (!period) return unknown('Tidak ada rentang jadwal kelompokmu yang mencakup tanggal ini di peta blok.')

  const events = academicAgenda.filter(event => event.start <= date && date <= event.end && appliesTo(event, schedule))
  const semesterBreak = events.some(isSemesterBreak)
  if (semesterBreak && period.label !== 'LIBUR SEMESTER') {
    return unknown(`Kedua sumber berbeda: peta blok mencatat ${period.label}, kalender pendidikan mencatat libur semester.`)
  }

  const kind = blockKind(period)
  if (kind === 'lab') {
    return { status: 'conflict', reason: `${period.label} — tanggal ini masuk rentang blok lab kelompok.` }
  }

  const exams = events.filter(event => event.exams)
  if (exams.length > 0) {
    const sessions = exams.map(event => `${event.label} (${formatCalendarRange(event.start, event.end)})`)
    return unknown(`Kalender pendidikan mencatat ${sessions.join(' dan ')}, tetapi tidak memuat jadwal sesi untuk tiap kelompok.`)
  }

  // Keep the week uncertain when the scope beyond the exam date is unconfirmed.
  const pas = academicAgenda.find(event => event.label.startsWith('PAS gasal') &&
    includesExamWeek(date, event.start) && appliesTo(event, schedule))
  if (pas) {
    return unknown(`Kalender pendidikan mencatat ${pas.label} pada ${formatCalendarDate(pas.start)}. Belum jelas apakah cek bentrok berlaku pada hari ujian saja atau sepanjang minggu ujian.`)
  }

  if (period.label === 'REMEDIAL') {
    return unknown('Peta blok mencatat remedial. Kalender pendidikan tidak mencatat sesi remedial kelompok ini pada tanggal tersebut.')
  }

  // If a break interrupts a block, use its last listed period for end-of-block exams.
  if (period.block && includesExamWeek(date, period.end) &&
    !schedule.periods.some(other => other.block === period.block && other.start > period.end)) {
    return unknown('Tanggal ini masuk minggu terakhir blok. Peta blok mencatat Ukom/ujian di akhir blok tanpa rincian tanggal per kelompok.')
  }

  if (kind === 'teori') {
    return { status: 'clear', reason: `${period.label} — blok teori tanpa bentrok yang tercatat pada sumber yang tersedia.` }
  }

  if (period.label === 'PRAKERIN' || period.label.startsWith('MAGANG DS')) {
    const activity = period.label === 'PRAKERIN' ? 'Prakerin' : period.label
    return unknown(`Peta blok mencatat ${activity}, tetapi tidak memuat hari dan jam kegiatan di tempat magang.`)
  }

  return unknown(`Peta blok mencatat ${period.label}, tetapi data jadwalnya belum cukup untuk memastikan bentrok pada tanggal ini.`)
}

export function checkAttendance<T extends { date: string | null }>(schedule: ClassSchedule | undefined, stages: readonly T[]) {
  const dates = stages.map(stage => ({ ...stage, ...checkDay(schedule, stage.date) }))
  const status: Status = dates.some(day => day.status === 'conflict') ? 'conflict'
    : dates.length > 0 && dates.every(day => day.status === 'clear') ? 'clear' : 'unknown'
  return { status, dates }
}
