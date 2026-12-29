import { createHmac } from 'node:crypto'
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
  if (!config || (!config.secure && !config.fixture) || process.env.KATALIS_LOCAL_APPLICATION === '1') return null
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

export function registrationRevision(session: string, slug: string, deadline: string, stages: readonly { name: string; date: string | null }[]) {
  return createHmac('sha256', session).update(JSON.stringify([slug, deadline, stages.map(({ name, date }) => [name, date])])).digest('hex')
}

function isOfficialName(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 120 && value === value.trim() && /\p{L}/u.test(value) &&
    !/[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u.test(value)
}

function isGroup(group: unknown): group is string {
  return typeof group === 'string' && /^(?:X-[A-G]|XI-[A-F]|XII-[A-G]|XIII-[A-E])[12]$/.test(group)
}

export const scheduleResultLabel = {
  clear: 'Tidak bentrok menurut jadwal',
  conflict: 'Bentrok — blok lab',
  unknown: 'Belum bisa dipastikan',
}

export const registrationDecisionLabel = {
  pending: 'Menunggu keputusan sekolah',
  approved: 'Disetujui sekolah',
}

type Outcome = keyof typeof scheduleResultLabel
type Decision = keyof typeof registrationDecisionLabel
type Attendance = { status: Outcome; dates: { name: string; date: string | null; status: Outcome; reason: string }[] }
type Receipt = { group: string; receivedAt: string; result: Attendance; scheduleRevision: string | null }
type RegistrationReply = { status: 'open'; deadline: string; officialName: string } | { status: 'received'; receipt: Receipt; decision?: Decision } |
  { status: 'closed' | 'invalid' | 'invalid-fields' | 'changed' | 'unavailable' | 'name-missing' }
type RegistrationRequest = { slug: string; session: string } & (
  { action: 'status' } | { action: 'submit'; group: string; result: Attendance; scheduleRevision: string | null }
)
type RegistrationListEntry = { slug: string; title: string; decision: Decision; receivedAt?: string }
type RegistrationListReply = { status: 'listed'; entries: RegistrationListEntry[] } | { status: 'closed' | 'invalid' | 'unavailable' }

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function isOutcome(value: unknown): value is Outcome {
  return typeof value === 'string' && Object.hasOwn(scheduleResultLabel, value)
}

function isDecision(value: unknown): value is Decision {
  return value === 'pending' || value === 'approved'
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

type RegistrationConfig = NonNullable<ReturnType<typeof registrationConfig>>

async function fetchRegistration(config: RegistrationConfig, request: RegistrationRequest | { action: 'list'; session: string }) {
  try {
    const requestService = config.fixture?.request ?? fetch
    const response = await requestService(config.endpoint, {
      method: 'POST', headers: { ...(config.fixture ? {} : { Authorization: `Bearer ${config.token}` }), 'Content-Type': 'application/json' },
      body: JSON.stringify(request), cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8_000),
    })
    if (request.action === 'list' && response.status === 404) return { status: 'closed' }
    return response.ok ? record(await response.json()) : null
  } catch {
    // A failed request never produces a receipt. Do not log student data.
    return null
  }
}

export async function requestRegistration(config: RegistrationConfig, request: RegistrationRequest): Promise<RegistrationReply> {
  const data = await fetchRegistration(config, request)
  const status = data?.status
  if (status === 'received') {
    const receipt = parseReceipt(data?.receipt)
    const decision = data?.decision
    if (receipt && decision === undefined) return { status, receipt }
    if (receipt && isDecision(decision)) return { status, receipt, decision }
  }
  if (status === 'open' && request.action === 'status' && isApplicationDeadline(data?.deadline) && isOfficialName(data?.officialName)) {
    return { status, deadline: data.deadline, officialName: data.officialName }
  }
  if (status === 'closed' || status === 'invalid' || status === 'invalid-fields' || status === 'changed' || status === 'name-missing') return { status }
  return { status: 'unavailable' }
}

export async function requestRegistrationList(config: RegistrationConfig, session: string): Promise<RegistrationListReply> {
  const data = await fetchRegistration(config, { action: 'list', session })
  const status = data?.status
  if (status === 'invalid-fields') return { status: 'closed' } // Older Webpersama does not support list.
  if (status === 'closed' || status === 'invalid') return { status }
  if (status !== 'listed' || !Array.isArray(data?.entries)) return { status: 'unavailable' }

  const entries: RegistrationListEntry[] = []
  for (const item of data.entries) {
    const entry = record(item)
    if (typeof entry?.slug !== 'string' || !registrationPath(entry.slug) ||
        typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > 140 ||
        !isDecision(entry.decision)) return { status: 'unavailable' }
    const receivedAt = entry.receivedAt
    entries.push({ slug: entry.slug, title: entry.title, decision: entry.decision,
      ...(typeof receivedAt === 'string' && Number.isFinite(Date.parse(receivedAt)) && { receivedAt }) })
  }
  return { status, entries }
}
