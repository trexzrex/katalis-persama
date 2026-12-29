import { NextRequest, NextResponse } from 'next/server'
import { REGISTRATION_RESULT, registrationConfig, registrationPath } from '../../../../lib/competition-registration'
import { submitAspiration } from '../../../../lib/aspiration'
import { field, readForm } from '../../../../lib/native-form'
import { portalDestination } from '../../../../lib/portal-destination'
import { APPLICATION_RESULT, applicationConfig, applicationOriginAllowed } from '../../../../lib/school-application'
import {
  ACCOUNT_RESULT_ID, SESSION_MAX_AGE, MAX_NIS, MAX_PASSWORD,
  isPhone, isSession, requestStudentAuth, studentAuthConfig, studentCookie, studentIp,
} from '../../../../lib/student-auth'

const account = '/akun'

function response(status: number, location?: string) {
  return new NextResponse(null, {
    status,
    headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) },
  })
}

function go(location: string) {
  return response(303, `${location}#${ACCOUNT_RESULT_ID}`)
}

function validNis(nis: string) {
  return nis.length <= MAX_NIS && /^[0-9]+$/.test(nis)
}

function validPassword(password: string) {
  return password.length >= 1 && password.length <= MAX_PASSWORD
}

export async function POST(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  const result = await handleAction(request, context)
  // Enhanced forms can keep their DOM on failure. Native posts still receive a 303.
  if (request.headers.get('accept') !== 'application/json' || result.status !== 303) return result
  const headers = new Headers(result.headers)
  const location = headers.get('location')
  headers.delete('location')
  return NextResponse.json({ location }, { headers })
}

async function handleAction(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const config = studentAuthConfig()
  if (!config) return response(404)
  const applicationActive = applicationConfig() !== null
  const originAllowed = applicationActive
    ? applicationOriginAllowed(request.headers.get('origin'), request.headers.get('host'))
    : request.headers.get('origin') === config.origin
  if (!originAllowed) return response(403)

  const { action } = await params
  const sessionCookie = studentCookie(config)

  switch (action) {
    case 'masuk': {
      const form = await readForm(request)
      const nis = field(form, 'nis')
      const password = field(form, 'password')
      const application = applicationActive && field(form, 'lanjut') === 'pengajuan'
      const slug = field(form, 'daftar')
      const registration = registrationConfig() && registrationPath(slug)
      const target = portalDestination(field(form, 'tujuan'))
      const onward = registration ? `&daftar=${slug}` : application ? '&lanjut=pengajuan' : target ? `&tujuan=${encodeURIComponent(target)}` : ''
      const again = (message: string) => go(`${account}?pesan=${message}${onward}`)
      if (!validNis(nis) || !validPassword(password)) return again('invalid')
      const ip = studentIp(config, request.headers)
      if (!ip) return again('unavailable')
      const result = await requestStudentAuth(config, { action: 'login', nis, password, ip })
      if (result.status !== 'ok') return again(result.status)

      const signedIn = registration ? response(303, `${registration}#${REGISTRATION_RESULT}`)
        : application ? response(303, APPLICATION_RESULT) : target ? response(303, target) : go(account)
      signedIn.cookies.set({ ...sessionCookie, value: result.session, maxAge: SESSION_MAX_AGE })
      return signedIn
    }
    case 'keluar': {
      const session = request.cookies.get(sessionCookie.name)?.value
      const result = isSession(session) ? await requestStudentAuth(config, { action: 'logout', session }) : null
      const signedOut = go(`${account}?pesan=${result?.status === 'unavailable' ? 'unavailable' : 'logout'}`)
      signedOut.cookies.set({ ...sessionCookie, value: '', maxAge: 0 })
      return signedOut
    }
    case 'sandi': {
      const form = await readForm(request)
      const current = field(form, 'current')
      const next = field(form, 'next')
      const confirm = field(form, 'confirm')
      const session = request.cookies.get(sessionCookie.name)?.value
      if (!isSession(session)) return go(`${account}?pesan=sessionEnded`)
      const back = (message: string) => response(303, `/akun/kelola/sandi?pesan=${message}`)
      if (!current || current.length > MAX_PASSWORD) return back('sandiLama')
      if (next.length < 8 || next.length > MAX_PASSWORD) return back('sandiPendek')
      if (next !== confirm) return back('sandiBeda')
      if (next === current) return back('sandiSama')
      const result = await requestStudentAuth(config, { action: 'password', session, current, next })
      if (result.status === 'ok') return back('sandiBerubah')
      if (result.status === 'invalid') return go(`${account}?pesan=sessionEnded`)
      const message = result.status === 'wrong-password' ? 'sandiLama'
        : result.status === 'invalid-fields' ? 'sandiTidakBerlaku'
          : result.status === 'limited' ? 'sandiTerbatas' : 'sandiGagal'
      return back(message)
    }
    case 'hapus-telepon':
    case 'telepon': {
      const form = await readForm(request)
      const value = field(form, 'nomor').trim()
      const session = request.cookies.get(sessionCookie.name)?.value
      if (!isSession(session)) return go(`${account}?pesan=sessionEnded`)
      const remove = action === 'hapus-telepon'
      if (remove && field(form, 'konfirmasi') !== 'hapus') return response(303, '/akun/kelola/telepon?pesan=konfirmasiHapus')
      if (!remove && !isPhone(value)) return response(303, '/akun/kelola/telepon?pesan=teleponTidakBerlaku')
      const result = await requestStudentAuth(config, remove ? { action: 'remove-phone', session, confirmed: true }
        : { action: 'phone', session, value })
      if (result.status === 'ok') return response(303, `/akun/kelola/telepon?pesan=${remove ? 'teleponDihapus' : 'teleponTersimpan'}`)
      if (result.status === 'invalid') return go(`${account}?pesan=sessionEnded`)
      const message = result.status === 'limited' ? 'teleponTerbatas' : remove ? 'hapusGagal' : 'teleponGagal'
      return response(303, `/akun/kelola/telepon?pesan=${message}`)
    }
    case 'aspirasi': {
      const form = await readForm(request)
      const identity = field(form, 'identitas')
      const message = field(form, 'pesan').trim()
      const session = request.cookies.get(sessionCookie.name)?.value
      if (!isSession(session)) return go(`${account}?pesan=sessionEnded`)
      if (identity !== 'tanpa-nama' && identity !== 'dengan-nama') return response(303, '/aspirasi?pesan=identitas')
      if (!message || message.length > 2000) return response(303, '/aspirasi?pesan=pesan')
      const saved = await submitAspiration(config, session, identity, message)
      return response(303, saved ? '/aspirasi?pesan=terkirim' : '/aspirasi?pesan=gagal')
    }
    default:
      return response(404)
  }
}
