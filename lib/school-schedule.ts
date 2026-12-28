import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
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
const development = process.env.NODE_ENV === 'development' && !process.env.VERCEL && process.env.KATALIS_CALENDAR_LOCAL === '1'
export const scheduleUnavailableReason = 'Data jadwal blok per kelas dan agenda sekolah belum tersedia di situs ini.'
type CalendarState = { version?: number; published?: { agenda: AcademicEvent[]; gasal: ClassSchedule[]; genap: ClassSchedule[] } }

export async function currentCalendar() {
  if (process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV !== 'production' || process.env.VERCEL !== '1') return createCalendar()
  try {
    const token = process.env.KATALIS_CATALOG_TOKEN
    if (!token || !/^[a-f0-9]{64}$/.test(token)) throw Error('Kalender tidak tersedia')
    const response = await fetch('https://persama.my.id/api/katalis/kalender', {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw Error('Kalender tidak tersedia')
    const state: CalendarState = await response.json()
    if (!state.version || !state.published?.agenda.length || state.published.gasal.length !== 50 || state.published.genap.length !== 40) throw Error('Kalender tidak lengkap')
    return createCalendar(state)
  } catch {
    // Never use a superseded timetable to declare attendance safe.
    return createCalendar({})
  }
}

function createCalendar(remote?: CalendarState) {
const localCalendar = remote !== undefined || development
const blocks = localCalendar ? undefined : published?.blocks ?? readLocalData<BlockData>('blocks-gasal-2026.json')
const agenda = published?.agenda ?? readLocalData<AgendaData>('academic-agenda-2026.json')
const classGroups: BlockData['grades'] = blocks && agenda ? blocks.grades : []
let blockSource = blocks && agenda
  ? { file: blocks.source, sheet: blocks.sheet, version: agenda.blockVersion, year: blocks.year }
  : null
let academicAgenda = blocks && agenda ? agenda.events : []

const schedulesByGroup = new Map(classGroups.flatMap(({ groups }) => groups.map(group => [group.id, group])))
const firstGasalBlock = [...schedulesByGroup.values()].flatMap(group => group.periods.map(period => period.start)).sort()[0]
const theory = /^T\s*\d+(?:\.\d+)?$/
const labLabels = new Set(agenda?.labLabels)
if (localCalendar) {
  for (const label of ['GRAVI','INFOR/KODING/BK','KANA/ANORLINK1','KANA/ANORLINK2','KANA/BTBRA/BK1','KANA/BTBRA/BK2',
    'FIS/KF/AKF &ELEKTROKIMIA/KKA/BK1','FIS/KF/AKF &ELEKTROKIMIA/KKA/BK2']) labLabels.add(label)
}

if (localCalendar) {
  const path = join(homedir(), '.katalis-kalender-uji.json')
  const state: CalendarState = remote ?? (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {})
  const data = state.published
  academicAgenda = data?.agenda ?? []
  schedulesByGroup.clear()
  classGroups.length = 0
  for (const group of [...(data?.gasal ?? []), ...(data?.genap ?? [])]) {
    const existing = schedulesByGroup.get(group.id)
    if (existing) existing.periods.push(...group.periods)
    else schedulesByGroup.set(group.id, group)
  }
  for (const grade of ['X','XI','XII','XIII']) {
    const groups = [...schedulesByGroup.values()].filter(g => g.grade === grade)
    if (groups.length) classGroups.push({ grade, groups })
  }
  blockSource = agenda && (classGroups.length || academicAgenda.length) ? {
    year: '2026/2027', file: [data?.gasal.length && 'Gasal', data?.genap.length && 'Genap'].filter(Boolean).join(' dan ') || 'Belum tersedia',
    sheet: 'PETA BLOK SISTEM', version: `${remote ? '2026/2027' : 'uji lokal'}-${state.version}`,
  } : null
}
const makassarDay = new Intl.DateTimeFormat('en', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Makassar',
})

function schoolDay(now = new Date()) {
  const parts = makassarDay.formatToParts(now)
  const part = (key: Intl.DateTimeFormatPartTypes) => parts.find(({ type }) => type === key)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

function getClassSchedule(id?: string | string[]) {
  return typeof id === 'string' ? schedulesByGroup.get(id) : undefined
}

function blockAt(schedule: ClassSchedule | undefined, date: string) {
  return schedule?.periods.find(period => period.start <= date && date <= period.end)
}

function calendarBlockPeriods(semester: Semester, schedule?: ClassSchedule): BlockPeriod[] {
  if (!schedule) return []
  if (localCalendar) return schedule.periods.filter(period => semesterForDate(period.start) === semester)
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

function blockKind({ label }: BlockPeriod) {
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

function agendaFor(semester: Semester, schedule?: ClassSchedule) {
  if (!agenda) return []
  const { start, end } = agenda.semesters[semester]
  return academicAgenda.filter(event => event.start <= end && start <= event.end && appliesTo(event, schedule))
}

function semesterRange(semester: Semester) {
  return agenda?.semesters[semester]
}

function semesterForDate(date: string) {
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

function scheduleDisagreements(semester: Semester, schedule?: ClassSchedule) {
  const term = semesterRange(semester)
  if ((!localCalendar && semester !== 'gasal') || !term) return []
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
  if (!localCalendar && missing.start <= date && date <= missing.end) {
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

  if (localCalendar && !academicAgenda.some(event => semesterForDate(event.start) === semesterForDate(date))) {
    return unknown('Agenda semester ini belum tersedia.')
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
    !schedule.periods.some(other => other.block === period.block && other.start > period.end && semesterForDate(other.start) === semesterForDate(date))) {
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

function checkAttendance<T extends { date: string | null }>(schedule: ClassSchedule | undefined, stages: readonly T[]) {
  const dates = stages.map(stage => ({ ...stage, ...checkDay(schedule, stage.date) }))
  const status: Status = dates.some(day => day.status === 'conflict') ? 'conflict'
    : dates.length > 0 && dates.every(day => day.status === 'clear') ? 'clear' : 'unknown'
  return { status, dates }
}

return { classGroups, blockSource, schoolDay, getClassSchedule, blockAt, calendarBlockPeriods, blockKind, agendaFor,
  semesterRange, semesterForDate, scheduleDisagreements, checkAttendance, managed: localCalendar }
}

export const { classGroups, blockSource, schoolDay, getClassSchedule, blockAt, calendarBlockPeriods, blockKind,
  agendaFor, semesterRange, semesterForDate, scheduleDisagreements, checkAttendance } = createCalendar()
