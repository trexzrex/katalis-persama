import { isIP } from 'node:net'
import { isPhone } from './phone.ts'
export { isPhone }

const HEX_SECRET = /^[0-9a-f]{64}$/
const UNSAFE_NAME = /[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u
export const SESSION_MAX_AGE = 8 * 60 * 60
export const MAX_NIS = 20
export const MAX_PASSWORD = 72
export const ACCOUNT_RESULT_ID = 'hasil-akun'
export const CRYSTAL_DEMO_SLUG = 'crystal-oktan-itb-2027'

type CrystalFixture = {
  origin: string
  request: (url: string, options: RequestInit) => Promise<Response>
  accountName?: (session: string) => string | null
}

export function crystalFixture(env: Record<string, string | undefined> = process.env) {
  if (env.KATALIS_UI_CRYSTAL_DEMO !== '1' || env.VERCEL || env.VERCEL_ENV) return null
  const { katalisCrystalFixture: fixture } = globalThis as typeof globalThis & { katalisCrystalFixture?: CrystalFixture }
  if (!fixture || typeof fixture.request !== 'function' || !/^http:\/\/(?:localhost|127\.0\.0\.1):[1-9]\d{0,4}$/.test(fixture.origin)) return null
  return fixture
}

export type StudentAuthConfig = {
  origin: string
  endpoint: string
  secure: boolean
  token: string
  fixture?: CrystalFixture
}

export function studentAuthConfig(env: Record<string, string | undefined> = process.env): StudentAuthConfig | null {
  if (env.KATALIS_UI_CRYSTAL_DEMO === '1') {
    const fixture = crystalFixture(env)
    // A missing fixture disables the demo instead of falling back to Webpersama.
    if (!fixture) return null
    return { origin: fixture.origin, endpoint: `${fixture.origin}/api/katalis/v1/akun`, secure: false, token: '', fixture }
  }
  const token = env.KATALIS_STUDENT_TOKEN
  if (!token || !HEX_SECRET.test(token) || token === env.KATALIS_CATALOG_TOKEN) return null
  if (env.NODE_ENV === 'production' && env.VERCEL_ENV === 'production') {
    if (env.KATALIS_STUDENT_LIVE !== '1' || env.KATALIS_LOCAL_STUDENT === '1' || env.NODE_TLS_REJECT_UNAUTHORIZED === '0') return null
    return {
      origin: 'https://katalis-persama.vercel.app', endpoint: 'https://persama.my.id/api/katalis/v1/akun', secure: true, token,
    }
  }
  if (env.NODE_ENV === 'development' && !env.VERCEL_ENV && env.KATALIS_LOCAL_STUDENT === '1') {
    return {
      origin: 'http://127.0.0.1:3116', endpoint: 'http://127.0.0.1:3117/api/katalis/v1/akun', secure: false, token,
    }
  }
  return null
}

export function studentCookie(config: StudentAuthConfig) {
  return {
    name: `${config.secure ? '__Host-' : ''}katalis-session`,
    path: '/',
    secure: config.secure,
    httpOnly: true,
    sameSite: 'strict' as const,
  }
}

export function isSession(value: unknown): value is string {
  return typeof value === 'string' && HEX_SECRET.test(value)
}

// The account service may return the student's roster name for display. Treat
// it as untrusted text: keep it short, trimmed, and free of control or bidi
// characters, and only use it in authenticated views.
export function isAccountName(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 120 && value === value.trim() &&
    /\p{L}/u.test(value) && !UNSAFE_NAME.test(value)
}

export function maskPhone(phone: string) {
  return `•••• ${phone.slice(-4)}`
}

export function studentIp(config: StudentAuthConfig, headers: Headers) {
  if (!config.secure) return '127.0.0.1'
  const ip = headers.get('x-vercel-forwarded-for')
  return ip && isIP(ip) ? ip : null
}

type LoginRequest = { action: 'login'; nis: string; password: string; ip: string }
type SessionRequest = { action: 'session' | 'logout'; session: string }
type PasswordRequest = { action: 'password'; session: string; current: string; next: string }
type PhoneRequest = { action: 'phone'; session: string; value: string } |
  { action: 'remove-phone'; session: string; confirmed: true }
type AuthRequest = LoginRequest | SessionRequest | PasswordRequest | PhoneRequest

type LoginResult = { status: 'ok'; session: string } | { status: 'invalid' | 'limited' | 'unavailable' }
type SessionResult = { status: 'ok'; officialName?: string; schoolClass?: string; phone?: string } | { status: 'invalid' | 'unavailable' }
type PasswordResult = { status: 'ok' } |
  { status: 'invalid' | 'wrong-password' | 'invalid-fields' | 'limited' | 'unavailable' }
type PhoneResult = { status: 'ok' } | { status: 'invalid' | 'invalid-fields' | 'limited' | 'unavailable' }

export function requestStudentAuth(config: StudentAuthConfig, request: LoginRequest): Promise<LoginResult>
export function requestStudentAuth(config: StudentAuthConfig, request: PasswordRequest): Promise<PasswordResult>
export function requestStudentAuth(config: StudentAuthConfig, request: PhoneRequest): Promise<PhoneResult>
export function requestStudentAuth(config: StudentAuthConfig, request: SessionRequest): Promise<SessionResult>
export async function requestStudentAuth(config: StudentAuthConfig, request: AuthRequest): Promise<LoginResult | SessionResult | PasswordResult | PhoneResult> {
  try {
    const requestService = config.fixture?.request ?? fetch
    const response = await requestService(config.endpoint, {
      method: 'POST',
      headers: { ...(config.fixture ? {} : { Authorization: `Bearer ${config.token}` }), 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return { status: 'unavailable' }
    const data: { status?: unknown; session?: unknown; officialName?: unknown; phone?: unknown; schoolClass?: unknown } | null = await response.json()
    const status = data?.status
    switch (request.action) {
      case 'login':
        if (status === 'invalid' || status === 'limited') return { status }
        if (status === 'ok' && isSession(data?.session)) return { status, session: data.session }
        break
      case 'session':
        if (status === 'invalid') return { status }
        if (status === 'ok') {
          return {
            status: 'ok',
            ...(isAccountName(data?.officialName) && { officialName: data.officialName }),
            ...(typeof data?.schoolClass === 'string' && /^XI{0,3} [A-G]$/.test(data.schoolClass) && { schoolClass: data.schoolClass }),
            ...(isPhone(data?.phone) && { phone: data.phone }),
          }
        }
        break
      case 'logout':
        if (status === 'ok' || status === 'invalid') return { status: 'ok' }
        break
      case 'password':
        if (status === 'ok') return { status: 'ok' }
        if (status === 'wrong-password' || status === 'invalid-fields' || status === 'invalid' || status === 'limited') {
          return { status }
        }
        break
      case 'remove-phone':
      case 'phone':
        if (status === 'ok') return { status: 'ok' }
        if (status === 'invalid-fields' || status === 'invalid' || status === 'limited') return { status }
        break
    }
  } catch {
    // Do not log request bodies, upstream error details, or identifiers.
  }
  return { status: 'unavailable' }
}
