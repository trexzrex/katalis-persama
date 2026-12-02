import { NextRequest, NextResponse } from 'next/server'
import { field, readForm } from '../../../../lib/native-form'
import { APPLICATION_PATH, APPLICATION_RESULT, applicationConfig, applicationOriginAllowed, isApplicationGroup, requestApplication } from '../../../../lib/school-application'
import { isSession, studentCookie } from '../../../../lib/student-auth'

function reply(status: number, location?: string) {
  return new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) } })
}

function retry(message: string, group?: string) {
  const query = new URLSearchParams({ pesan: message })
  if (group) query.set('kelas', group)
  return reply(303, `${APPLICATION_PATH}?${query}#hasil-pengajuan`)
}

export async function POST(request: NextRequest) {
  const config = applicationConfig()
  if (!config) return reply(404)
  if (!applicationOriginAllowed(request.headers.get('origin'), request.headers.get('host'))) return reply(403)

  const session = request.cookies.get(studentCookie(config.auth).name)?.value
  if (!isSession(session)) return retry('invalid')
  const group = field(await readForm(request), 'kelas')
  if (!isApplicationGroup(group)) return retry('group')

  const result = await requestApplication(config, { action: 'submit', session, group })
  if (result.status === 'saved') return reply(303, APPLICATION_RESULT)
  return retry(result.status, result.status === 'unavailable' ? group : undefined)
}
