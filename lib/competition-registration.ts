import { createHash } from 'node:crypto'
import { isCalendarDate } from './calendar-date.ts'
import { competitions } from './competitions.ts'
import { studentAuthConfig } from './student-auth.ts'

export const REGISTRATION_RESULT = 'hasil-pengajuan'
export const CATALOG_TEST_SLUG = 'oktan-itb-2027'

export function registrationPath(slug: unknown) {
  if (typeof slug !== 'string' || slug.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      slug === CATALOG_TEST_SLUG || slug === 'uji-pengajuan-sekolah' || competitions.some(entry => entry.slug === slug)) return null
  return `/akun/daftar/${slug}`
}

export function registrationConfig() {
  const config = studentAuthConfig()
  if (!config?.secure || process.env.KATALIS_LOCAL_APPLICATION === '1') return null
  return { ...config, endpoint: new URL('pendaftaran', config.endpoint).href }
}

export function isApplicationDeadline(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) &&
    isCalendarDate(value.slice(0, 10))
}

export function isUpcomingApplicationDeadline(value: unknown, now = Date.now()): value is string {
  return isApplicationDeadline(value) && Date.parse(`${value}:00+08:00`) > now
}

const wita = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Makassar', dateStyle: 'long', timeStyle: 'short',
})

export function formatWita(instant: string) {
  return `${wita.format(new Date(instant))} WITA`
}

export function formatApplicationDeadline(deadline: string) {
  return formatWita(`${deadline}:00+08:00`)
}

export function registrationRevision(deadline: string, stages: readonly { name: string; date: string | null }[]) {
  return createHash('sha256').update(JSON.stringify([deadline, stages.map(({ name, date }) => [name, date])])).digest('hex')
}

export function registrationName(value: string) {
  const name = value.trim().normalize('NFC')
  return name.length >= 2 && name.length <= 120 && /\p{L}/u.test(name) && !/[\p{Cc}\p{Cs}\u202A-\u202E\u2066-\u2069]/u.test(name) ? name : ''
}

function isGroup(group: unknown): group is string {
  return typeof group === 'string' && /^(?:X-[A-G]|XI-[A-F]|XII-[A-G]|XIII-[A-E])[12]$/.test(group)
}

export const scheduleResultLabel = {
  clear: 'Tidak bentrok menurut jadwal',
  conflict: 'Bentrok — blok lab',
  unknown: 'Belum bisa dipastikan',
}

type Outcome = keyof typeof scheduleResultLabel
type Attendance = { status: Outcome; dates: { name: string; date: string | null; status: Outcome; reason: string }[] }
type Receipt = { group: string; receivedAt: string; result: Attendance; scheduleRevision: string | null }
type RegistrationReply = { status: 'open'; deadline: string } | { status: 'received'; receipt: Receipt } |
  { status: 'closed' | 'invalid' | 'invalid-fields' | 'changed' | 'unavailable' }
type RegistrationRequest = { slug: string; session: string } & (
  { action: 'status' } | { action: 'submit'; name: string; group: string; result: Attendance; scheduleRevision: string | null }
)

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function isOutcome(value: unknown): value is Outcome {
  return typeof value === 'string' && Object.hasOwn(scheduleResultLabel, value)
}

function parseReceipt(input: unknown): Receipt | null {
  const receipt = record(input)
  const result = record(receipt?.result)
  if (!receipt || !result || !isGroup(receipt.group) || typeof receipt.receivedAt !== 'string' ||
      !Number.isFinite(Date.parse(receipt.receivedAt)) || !isOutcome(result.status) ||
      (receipt.scheduleRevision !== null && typeof receipt.scheduleRevision !== 'string') ||
      !Array.isArray(result.dates) || result.dates.length < 1 || result.dates.length > 30) return null

  const dates: Attendance['dates'] = []
  for (const value of result.dates) {
    const stage = record(value)
    if (!stage || typeof stage.name !== 'string' || typeof stage.reason !== 'string' || !isOutcome(stage.status) ||
        (stage.date !== null && !(typeof stage.date === 'string' && isCalendarDate(stage.date)))) return null
    dates.push({ name: stage.name, date: stage.date, status: stage.status, reason: stage.reason })
  }
  return { group: receipt.group, receivedAt: receipt.receivedAt, scheduleRevision: receipt.scheduleRevision,
    result: { status: result.status, dates } }
}

export async function requestRegistration(config: NonNullable<ReturnType<typeof registrationConfig>>, request: RegistrationRequest): Promise<RegistrationReply> {
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST', headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(request), cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8_000),
    })
    if (response.ok) {
      const data = record(await response.json())
      const status = data?.status
      if (status === 'received') {
        const receipt = parseReceipt(data?.receipt)
        if (receipt) return { status, receipt }
      }
      if (status === 'open' && isApplicationDeadline(data?.deadline)) return { status, deadline: data.deadline }
      if (status === 'closed' || status === 'invalid' || status === 'invalid-fields' || status === 'changed') return { status }
    }
  } catch {
    // A failed request never produces a receipt. Do not log student data.
  }
  return { status: 'unavailable' }
}
