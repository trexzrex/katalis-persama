import { createHmac, timingSafeEqual } from 'node:crypto'
import { isCalendarDate } from './calendar-date.ts'
import { APPLICATION_OUTCOMES, APPLICATION_STAGE_REASONS } from './school-application'

export const DEMO_PATH = '/demo'
export const DEMO_APPLICATION_PATH = '/demo/pengajuan'
export const DEMO_RESULT = `${DEMO_APPLICATION_PATH}#hasil-demo`
export const DEMO_LOGIN = '/demo'
export const DEMO_REVIEW_PATH = '/demo/panel'
export const DEMO_GROUPS = {
  'demo-a': 'Kelompok Demo A',
  'demo-b': 'Kelompok Demo B',
  'demo-c': 'Kelompok Demo C',
} as const

const HEX_SECRET = /^[0-9a-f]{64}$/
const REVIEW_COOKIE = 'katalis-demo-review'
const REVIEW_PURPOSE = 'katalis-demo-panel'

type Group = keyof typeof DEMO_GROUPS
type Outcome = keyof typeof APPLICATION_OUTCOMES
type Stage = { name: string; date: string | null; outcome: Outcome; reason: keyof typeof APPLICATION_STAGE_REASONS }
type Result = { status: 'closed' | 'invalid' | 'group' | 'unavailable' } | { status: 'open'; deadline: string } |
  { status: 'saved'; group: Group; outcome: Outcome; stages: Stage[] }
type PanelEntry = { group: Group; label: string; outcome: Outcome; stages: Stage[] }

export function demoConfig(env: Record<string, string | undefined> = process.env) {
  const { KATALIS_DEMO: demo, KATALIS_DEMO_TOKEN: token, KATALIS_DEMO_ENDPOINT: endpoint = 'https://persama.my.id/api/katalis/demo' } = env
  if (demo !== '1' || !token || !HEX_SECRET.test(token)) return null
  if (env.NODE_ENV === 'production' && (!endpoint.startsWith('https://'))) return null
  return { token, endpoint, secure: env.NODE_ENV === 'production' }
}

export function demoCookie(config: NonNullable<ReturnType<typeof demoConfig>>) {
  return {
    name: 'katalis-demo-session',
    path: DEMO_PATH,
    secure: config.secure,
    httpOnly: true,
    sameSite: 'strict' as const,
  }
}

export function isDemoSession(value: unknown): value is string {
  return typeof value === 'string' && HEX_SECRET.test(value)
}

export function isDemoGroup(value: unknown): value is Group {
  return typeof value === 'string' && Object.hasOwn(DEMO_GROUPS, value)
}

// Demo posts stay on the same origin. Cookies are SameSite=strict as well.
export function demoOriginAllowed(origin: string | null, host: string | null) {
  if (!origin || !host) return false
  try {
    const url = new URL(origin)
    if (url.host !== host) return false
    if (url.protocol === 'https:') return true
    return url.protocol === 'http:' && (url.hostname === '127.0.0.1' || url.hostname === 'localhost')
  } catch {
    return false
  }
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

async function post(config: NonNullable<ReturnType<typeof demoConfig>>, body: Record<string, unknown>) {
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return null
    return await response.json() as Record<string, unknown> | null
  } catch {
    // Never log credentials or submission data.
    return null
  }
}

export async function demoLogin(config: NonNullable<ReturnType<typeof demoConfig>>, nis: string, password: string) {
  const data = await post(config, { action: 'login', nis, password })
  if (data?.status === 'invalid') return { status: 'invalid' } as const
  if (data?.status === 'ok' && isDemoSession(data.session)) return { status: 'ok', session: data.session } as const
  return { status: 'unavailable' } as const
}

export async function demoLogout(config: NonNullable<ReturnType<typeof demoConfig>>, session: string) {
  await post(config, { action: 'logout', session })
}

export async function demoSession(config: NonNullable<ReturnType<typeof demoConfig>>, session: string) {
  const data = await post(config, { action: 'session', session })
  if (data?.status === 'ok') return { status: 'ok' } as const
  if (data?.status === 'invalid') return { status: 'invalid' } as const
  return { status: 'unavailable' } as const
}

export async function demoApplication(config: NonNullable<ReturnType<typeof demoConfig>>, request:
  { action: 'status'; session: string } | { action: 'submit'; session: string; group: Group }): Promise<Result> {
  const data = await post(config, request)
  if (data) {
    const { status, group, outcome, deadline, stages } = data
    if (status === 'saved' && isDemoGroup(group) && isOutcome(outcome) &&
      Array.isArray(stages) && stages.length === 2 && stages.every(isStage)) {
      return { status, group, outcome, stages }
    }
    if (status === 'open' && request.action === 'status' && typeof deadline === 'string' && isCalendarDate(deadline)) {
      return { status, deadline }
    }
    if (status === 'closed' || status === 'invalid' || (status === 'group' && request.action === 'submit')) {
      return { status }
    }
  }
  return { status: 'unavailable' }
}

export async function demoPanel(config: NonNullable<ReturnType<typeof demoConfig>>) {
  const data = await post(config, { action: 'panel' })
  if (data?.status !== 'ok' || !Array.isArray(data.receipts)) return null
  const entries = data.receipts.filter((item): item is PanelEntry => {
    if (!item || typeof item !== 'object') return false
    const { group, label, outcome, stages } = item as Record<string, unknown>
    return isDemoGroup(group) && typeof label === 'string' && isOutcome(outcome) &&
      Array.isArray(stages) && stages.length === 2 && stages.every(isStage)
  })
  return entries.length === data.receipts.length ? entries : null
}

export function reviewToken(env: Record<string, string | undefined> = process.env) {
  const secret = env.KATALIS_DEMO_REVIEWER
  if (!secret || secret.length < 8) return null
  return createHmac('sha256', secret).update(REVIEW_PURPOSE).digest('hex')
}

export function reviewCookie() {
  return { name: REVIEW_COOKIE, path: DEMO_REVIEW_PATH, httpOnly: true, sameSite: 'strict' as const }
}

export function reviewAllowed(value: unknown, env: Record<string, string | undefined> = process.env) {
  const expected = reviewToken(env)
  if (!expected || typeof value !== 'string' || value.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(value), Buffer.from(expected))
}

export function reviewPassword(value: unknown, env: Record<string, string | undefined> = process.env) {
  const expected = reviewToken(env)
  if (!expected || typeof value !== 'string' || value.length === 0) return false
  const actual = createHmac('sha256', value).update(REVIEW_PURPOSE).digest('hex')
  return timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
}
