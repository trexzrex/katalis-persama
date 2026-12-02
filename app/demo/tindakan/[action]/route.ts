import { NextRequest, NextResponse } from 'next/server'
import { field, readForm } from '../../../../lib/native-form'
import {
  DEMO_LOGIN, DEMO_RESULT, demoConfig, demoCookie, demoLogin, demoLogout, demoOriginAllowed, isDemoSession,
} from '../../../../lib/demo-application'
import { ACCOUNT_RESULT_ID, MAX_NIS } from '../../../../lib/student-auth'

const SESSION_MAX_AGE = 8 * 60 * 60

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
  const config = demoConfig()
  if (!config) return response(404)
  if (!demoOriginAllowed(request.headers.get('origin'), request.headers.get('host'))) return response(403)

  const { action } = await params
  const sessionCookie = demoCookie(config)

  switch (action) {
    case 'masuk': {
      const form = await readForm(request)
      const nis = field(form, 'nis')
      const password = field(form, 'password')
      if (!validNis(nis) || password !== nis) return go(`${DEMO_LOGIN}?pesan=invalid`)
      const result = await demoLogin(config, nis, password)
      if (result.status === 'invalid') return go(`${DEMO_LOGIN}?pesan=invalid`)
      if (result.status !== 'ok') return go(`${DEMO_LOGIN}?pesan=unavailable`)
      const signedIn = response(303, DEMO_RESULT)
      signedIn.cookies.set({ ...sessionCookie, value: result.session, maxAge: SESSION_MAX_AGE })
      return signedIn
    }
    case 'keluar': {
      const session = request.cookies.get(sessionCookie.name)?.value
      if (isDemoSession(session)) await demoLogout(config, session)
      const signedOut = go(`${DEMO_LOGIN}?pesan=logout`)
      signedOut.cookies.set({ ...sessionCookie, value: '', maxAge: 0 })
      return signedOut
    }
    default:
      return response(404)
  }
}
