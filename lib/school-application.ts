import { studentAuthConfig } from './student-auth'
import { isCalendarDate } from './calendar-date.ts'

export const APPLICATION_SLUG = 'uji-pengajuan-sekolah'
export const APPLICATION_PATH = '/akun/pengajuan'
export const APPLICATION_ORIGIN = 'http://127.0.0.1:3116'
export const APPLICATION_RESULT = `${APPLICATION_PATH}#hasil-pengajuan`
export const APPLICATION_LOGIN = '/akun?lanjut=pengajuan'
export const APPLICATION_GROUPS = { 'uji-a': 'Kelompok Uji A', 'uji-b': 'Kelompok Uji B', 'uji-c': 'Kelompok Uji C' } as const
export const APPLICATION_OUTCOMES = {
  conflict: 'Bentrok — blok lab',
  unknown: 'Belum bisa dipastikan',
  clear: 'Tidak bentrok menurut jadwal',
} as const
export const APPLICATION_STAGE_REASONS = {
  lab: 'Bentrok — blok lab',
  uncovered: 'Belum bisa dipastikan — jadwal uji belum mencakup tanggal ini',
  'missing-date': 'Belum bisa dipastikan — tanggal belum diumumkan',
  'no-conflict': 'Tidak bentrok menurut jadwal',
} as const

type Group = keyof typeof APPLICATION_GROUPS
type Outcome = keyof typeof APPLICATION_OUTCOMES
type Stage = { name: string; date: string | null; outcome: Outcome; reason: keyof typeof APPLICATION_STAGE_REASONS }
type Request = { action: 'status'; session: string } | { action: 'submit'; session: string; group: Group }
type Result = { status: 'closed' | 'invalid' | 'group' | 'unavailable' } | { status: 'open'; deadline: string } |
  { status: 'saved'; group: Group; outcome: Outcome; stages: Stage[] }

export function applicationConfig(env: Record<string, string | undefined> = process.env) {
  if (env.NODE_ENV === 'production' && env.VERCEL_ENV === 'production') {
    // Production test flow: only with the explicit flag and the live student
    // service; real student accounts stay usable for login.
    if (env.KATALIS_APPLICATION_TEST !== '1' || env.KATALIS_STUDENT_LIVE !== '1' ||
      env.KATALIS_LOCAL_STUDENT === '1') return null
    const auth = studentAuthConfig(env)
    if (!auth || !auth.secure) return null
    return { auth, endpoint: 'https://persama.my.id/api/katalis/v1/pengajuan' }
  }
  if (env.NODE_ENV !== 'development' || env.VERCEL_ENV || env.VERCEL ||
    env.KATALIS_LOCAL_APPLICATION !== '1' || env.KATALIS_LOCAL_CATALOG === '1' || env.KATALIS_STUDENT_LIVE === '1') return null
  const auth = studentAuthConfig(env)
  if (!auth || auth.secure) return null
  return { auth, endpoint: 'http://127.0.0.1:3117/api/katalis/v1/pengajuan' }
}

function isPrivateIpv4(hostname: string) {
  const octets = hostname.split('.').map(Number)
  if (octets.length !== 4 || octets.some(value => !Number.isInteger(value) || value < 0 || value > 255)) return false
  return octets[0] === 10 || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
}

// LAN access is opt-in and limited to the fixture form port on a private IPv4.
export function applicationOriginAllowed(origin: string | null, host: string | null, env = process.env) {
  if (!origin || !host) return false
  if (env.NODE_ENV === 'production' && env.VERCEL_ENV === 'production') {
    return origin === 'https://katalis-persama.vercel.app' && host === 'katalis-persama.vercel.app'
  }
  try {
    const url = new URL(origin)
    if (url.protocol !== 'http:' || url.port !== '3116') return false
    const loopback = (name: string) => name === '127.0.0.1' || name === 'localhost'
    // NextURL normalizes 127.0.0.1 to localhost, so accept either loopback spelling.
    const sameHost = url.host === host ||
      (loopback(url.hostname) && loopback(host.split(':')[0]) && host.endsWith(':3116'))
    if (!sameHost) return false
    if (loopback(url.hostname)) return true
    return env.KATALIS_LOCAL_LAN === '1' && isPrivateIpv4(url.hostname)
  } catch {
    return false
  }
}

export function isApplicationGroup(value: unknown): value is Group {
  return typeof value === 'string' && Object.hasOwn(APPLICATION_GROUPS, value)
}

function isOutcome(value: unknown): value is Outcome {
  return typeof value === 'string' && Object.hasOwn(APPLICATION_OUTCOMES, value)
}

function isStage(value: unknown): value is Stage {
  if (!value || typeof value !== 'object') return false
  const { name, date, outcome, reason } = value as Record<string, unknown>
  return typeof name === 'string' && name.trim().length > 0 &&
    (date === null || (typeof date === 'string' && isCalendarDate(date))) && isOutcome(outcome) &&
    typeof reason === 'string' && Object.hasOwn(APPLICATION_STAGE_REASONS, reason)
}

export async function requestApplication(config: NonNullable<ReturnType<typeof applicationConfig>>, request: Request): Promise<Result> {
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.auth.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...request, slug: APPLICATION_SLUG }),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    })
    if (response.ok) {
      const data = await response.json() as Record<string, unknown> | null
      if (data) {
        const { status, group, outcome, deadline, stages } = data
        if (status === 'saved' && isApplicationGroup(group) && isOutcome(outcome) &&
          Array.isArray(stages) && stages.length === 2 && stages.every(isStage)) return { status, group, outcome, stages }
        if (status === 'open' && request.action === 'status' && typeof deadline === 'string' && isCalendarDate(deadline)) return { status, deadline }
        if (status === 'closed' || status === 'invalid' || (status === 'group' && request.action === 'submit')) return { status }
      }
    }
  } catch {
    // Service failures can be retried; never log credentials or submission data.
  }
  return { status: 'unavailable' }
}
