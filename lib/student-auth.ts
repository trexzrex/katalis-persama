import { isIP } from 'node:net'

const HEX_SECRET = /^[0-9a-f]{64}$/
export const SESSION_MAX_AGE = 8 * 60 * 60
export const MIN_NEW_PASSWORD = 15
export const MAX_PASSWORD = 128
export const MAX_NIS = 20
export const ACCOUNT_RESULT_ID = 'hasil-akun'

export type StudentAuthConfig = {
  origin: string
  endpoint: string
  secure: boolean
  token: string
}

export function studentAuthConfig(env: Record<string, string | undefined> = process.env): StudentAuthConfig | null {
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
    path: config.secure ? '/' : '/akun',
    secure: config.secure,
    httpOnly: true,
    sameSite: 'strict' as const,
  }
}

export function isSession(value: unknown): value is string {
  return typeof value === 'string' && HEX_SECRET.test(value)
}

export function studentIp(config: StudentAuthConfig, headers: Headers) {
  if (!config.secure) return '127.0.0.1'
  const ip = headers.get('x-vercel-forwarded-for')
  return ip && isIP(ip) ? ip : null
}

type LoginRequest = { action: 'login'; nis: string; password: string; ip: string }
type ChangePasswordRequest = { action: 'change'; session: string; currentPassword?: string; newPassword: string }
type SessionRequest = { action: 'session' | 'logout'; session: string }
type AuthRequest = LoginRequest | ChangePasswordRequest | SessionRequest

type PasswordResult = { status: 'ok' | 'invalid' | 'password' | 'limited' | 'unavailable' }
type LoginResult = { status: 'ok'; session: string; mustChange: boolean } | { status: 'invalid' | 'limited' | 'unavailable' }
type SessionResult = { status: 'ok'; mustChange: boolean } | { status: 'invalid' | 'unavailable' }

export function requestStudentAuth(config: StudentAuthConfig, request: ChangePasswordRequest): Promise<PasswordResult>
export function requestStudentAuth(config: StudentAuthConfig, request: LoginRequest): Promise<LoginResult>
export function requestStudentAuth(config: StudentAuthConfig, request: SessionRequest): Promise<SessionResult>
export async function requestStudentAuth(config: StudentAuthConfig, request: AuthRequest): Promise<PasswordResult | LoginResult | SessionResult> {
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return { status: 'unavailable' }
    const data: { status?: unknown; session?: unknown; mustChange?: unknown } | null = await response.json()
    const status = data?.status
    switch (request.action) {
      case 'change':
        if (status === 'ok' || status === 'invalid' || status === 'password' || status === 'limited') return { status }
        break
      case 'login':
        if (status === 'invalid' || status === 'limited') return { status }
        if (status === 'ok' && isSession(data?.session) && typeof data?.mustChange === 'boolean') {
          return { status, session: data.session, mustChange: data.mustChange }
        }
        break
      case 'session':
        if (status === 'invalid') return { status }
        if (status === 'ok' && typeof data?.mustChange === 'boolean') return { status, mustChange: data.mustChange }
        break
      case 'logout':
        if (status === 'ok' || status === 'invalid') return { status: 'ok', mustChange: false }
        break
    }
  } catch {
    // Do not log request bodies, upstream error details, or identifiers.
  }
  return { status: 'unavailable' }
}
