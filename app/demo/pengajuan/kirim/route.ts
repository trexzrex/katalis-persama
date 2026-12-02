import { NextRequest, NextResponse } from 'next/server'
import { field, readForm } from '../../../../lib/native-form'
import {
  DEMO_APPLICATION_PATH, DEMO_RESULT, demoApplication, demoConfig, demoCookie, demoOriginAllowed, isDemoGroup, isDemoSession,
} from '../../../../lib/demo-application'

function reply(status: number, location?: string) {
  return new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) } })
}

function retry(message: string, group?: string) {
  const query = new URLSearchParams({ pesan: message })
  if (group) query.set('kelas', group)
  return reply(303, `${DEMO_APPLICATION_PATH}?${query}#hasil-demo`)
}

export async function POST(request: NextRequest) {
  const config = demoConfig()
  if (!config) return reply(404)
  if (!demoOriginAllowed(request.headers.get('origin'), request.headers.get('host'))) return reply(403)

  const session = request.cookies.get(demoCookie(config).name)?.value
  if (!isDemoSession(session)) return retry('invalid')
  const group = field(await readForm(request), 'kelas')
  if (!isDemoGroup(group)) return retry('group')

  const result = await demoApplication(config, { action: 'submit', session, group })
  if (result.status === 'saved') return reply(303, DEMO_RESULT)
  return retry(result.status, result.status === 'unavailable' ? group : undefined)
}
