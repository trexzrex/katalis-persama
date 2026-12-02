import { NextRequest, NextResponse } from 'next/server'
import { REGISTRATION_RESULT, registrationConfig, registrationPath } from '../../../../lib/competition-registration'
import { field, readForm } from '../../../../lib/native-form'
import { portalDestination } from '../../../../lib/portal-destination'
import { APPLICATION_RESULT, applicationConfig, applicationOriginAllowed } from '../../../../lib/school-application'
import {
  ACCOUNT_RESULT_ID, SESSION_MAX_AGE, MAX_NIS,
  isSession, requestStudentAuth, studentAuthConfig, studentCookie, studentIp,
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

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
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
      if (!validNis(nis) || password !== nis) return again('invalid')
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
    default:
      return response(404)
  }
}
