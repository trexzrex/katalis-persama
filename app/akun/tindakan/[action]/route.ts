import { NextRequest, NextResponse } from 'next/server'
import {
  ACCOUNT_RESULT_ID, ACTIVATION_MAX_AGE, SESSION_MAX_AGE, MAX_NIS, MAX_PASSWORD, MIN_NEW_PASSWORD,
  activationProof, createActivationProof, isSession, requestStudentAuth,
  studentAuthConfig, studentCookie, studentIp,
} from '../../../../lib/student-auth'

const account = '/akun'
const activation = '/akun/aktivasi'
const maxFormBytes = 4096

function response(status: number, location?: string) {
  return new NextResponse(null, {
    status,
    headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) },
  })
}

function go(location: string) {
  return response(303, `${location}#${ACCOUNT_RESULT_ID}`)
}

async function readForm(request: Request) {
  // All account forms use native URL encoding; cap actual bytes, not a supplied length.
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let size = 0
  let body = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return new URLSearchParams(body + decoder.decode())
      size += value.byteLength
      if (size > maxFormBytes) {
        void reader.cancel().catch(() => {})
        return null
      }
      body += decoder.decode(value, { stream: true })
    }
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

function field(form: URLSearchParams | null, name: string) {
  const values = form?.getAll(name)
  return values?.length === 1 ? values[0] : ''
}

function validNis(nis: string) {
  return nis.length <= MAX_NIS && /^[0-9]+$/.test(nis)
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const config = studentAuthConfig()
  if (!config) return response(404)
  if (request.headers.get('origin') !== config.origin) return response(403)

  const { action } = await params
  const actCookie = studentCookie(config, 'activation')
  const sessionCookie = studentCookie(config, 'session')

  switch (action) {
    case 'mulai': {
      const started = go(activation)
      started.cookies.set({ ...actCookie, value: createActivationProof(), maxAge: ACTIVATION_MAX_AGE })
      return started
    }
    case 'cek':
    case 'aktifkan': {
      const proof = activationProof(request.cookies.get(actCookie.name)?.value)
      if (!proof) {
        const expired = go(`${activation}?pesan=expired`)
        expired.cookies.set({ ...actCookie, value: '', maxAge: 0 })
        return expired
      }
      // The redirected page checks approval on the server. No approval state comes from the URL.
      if (action === 'cek') return go(`${activation}?cek=1`)

      const form = await readForm(request)
      const nis = field(form, 'nis')
      const initialPassword = field(form, 'initialPassword')
      const newPassword = field(form, 'newPassword')
      const retry = `${activation}?cek=1&pesan=`
      if (!validNis(nis) || initialPassword !== nis) return go(`${retry}activationInvalid`)
      if (newPassword.length < MIN_NEW_PASSWORD || newPassword.length > MAX_PASSWORD || newPassword === nis) {
        return go(`${retry}password`)
      }
      const result = await requestStudentAuth(config, { action: 'activate', proof, nis, initialPassword, newPassword })
      if (result.status === 'invalid') return go(`${retry}activationInvalid`)
      if (result.status !== 'ok') return go(`${retry}${result.status}`)

      const activated = go(`${account}?pesan=activated`)
      activated.cookies.set({ ...actCookie, value: '', maxAge: 0 })
      return activated
    }
    case 'masuk': {
      const form = await readForm(request)
      const nis = field(form, 'nis')
      const password = field(form, 'password')
      if (!validNis(nis) || !password || password.length > MAX_PASSWORD) return go(`${account}?pesan=invalid`)
      const ip = studentIp(config, request.headers)
      if (!ip) return go(`${account}?pesan=unavailable`)
      const result = await requestStudentAuth(config, { action: 'login', nis, password, ip })
      if (result.status !== 'ok') return go(`${account}?pesan=${result.status}`)

      const signedIn = go(account)
      signedIn.cookies.set({ ...sessionCookie, value: result.session, maxAge: SESSION_MAX_AGE })
      signedIn.cookies.set({ ...actCookie, value: '', maxAge: 0 })
      return signedIn
    }
    case 'ubah-sandi': {
      const session = request.cookies.get(sessionCookie.name)?.value
      if (!isSession(session)) return go(`${account}?pesan=sessionEnded`)

      const form = await readForm(request)
      const currentPassword = field(form, 'currentPassword')
      const newPassword = field(form, 'newPassword')
      if (!currentPassword || currentPassword.length > MAX_PASSWORD) return go(`${account}?pesan=changeInvalid`)
      if (newPassword.length < MIN_NEW_PASSWORD || newPassword.length > MAX_PASSWORD || newPassword === currentPassword) {
        return go(`${account}?pesan=changePassword`)
      }

      const { status } = await requestStudentAuth(config, { action: 'change', session, currentPassword, newPassword })
      if (status === 'invalid') return go(`${account}?pesan=changeInvalid`)
      if (status === 'password') return go(`${account}?pesan=changePassword`)
      if (status === 'limited') return go(`${account}?pesan=changeLimited`)
      if (status === 'unavailable') return go(`${account}?pesan=unavailable`)

      const changed = go(`${account}?pesan=passwordChanged`)
      changed.cookies.set({ ...sessionCookie, value: '', maxAge: 0 })
      return changed
    }
    case 'keluar': {
      const session = request.cookies.get(sessionCookie.name)?.value
      const result = isSession(session) ? await requestStudentAuth(config, { action: 'logout', session }) : null
      const signedOut = go(`${account}?pesan=${result?.status === 'unavailable' ? 'unavailable' : 'logout'}`)
      signedOut.cookies.set({ ...sessionCookie, value: '', maxAge: 0 })
      return signedOut
    }
    default:
      return response(404)
  }
}
