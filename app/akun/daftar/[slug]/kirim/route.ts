import type { NextRequest } from 'next/server'
import { createHash } from 'node:crypto'
import { isUpcomingApplicationDeadline, REGISTRATION_RESULT, registrationConfig, registrationName, registrationPath, registrationRevision, requestRegistration } from '../../../../../lib/competition-registration'
import { field, readForm } from '../../../../../lib/native-form'
import { blockSource, checkAttendance, getClassSchedule } from '../../../../../lib/school-schedule'
import { ACCOUNT_RESULT_ID, isSession, studentCookie } from '../../../../../lib/student-auth'
import { getPublishedCompetition } from '../../../../../lib/webpersama-catalog'

function respond(status: number, location?: string) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) } })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const path = registrationPath(slug)
  const config = registrationConfig()
  if (!config || !path) return respond(404)
  if (request.headers.get('origin') !== config.origin) return respond(403)

  const back = (message?: string) => respond(303, `${path}${message ? `?pesan=${message}` : ''}#${REGISTRATION_RESULT}`)
  const signIn = () => respond(303, `/akun?daftar=${slug}&pesan=sessionEnded#${ACCOUNT_RESULT_ID}`)
  const session = request.cookies.get(studentCookie(config).name)?.value
  if (!isSession(session)) return signIn()

  const form = await readForm(request)
  const name = registrationName(field(form, 'nama'))
  const schedule = getClassSchedule(field(form, 'kelas'))
  if (!name || !schedule) return back('invalid-fields')

  const competition = await getPublishedCompetition(slug)
  if (competition.kind === 'unavailable') return back('unavailable')
  if (competition.kind !== 'ready' || competition.source !== 'production' || competition.entry.registrationMode !== 'sekolah' ||
      !isUpcomingApplicationDeadline(competition.entry.applicationDeadline)) return back()
  if (field(form, 'revisi') !== registrationRevision(competition.entry.applicationDeadline, competition.entry.attendanceStages)) {
    return back('changed')
  }

  const packedSchedule = process.env.KATALIS_PUBLISHED_SCHEDULE
  const scheduleRevision = blockSource && packedSchedule ? createHash('sha256').update(packedSchedule).digest('hex') : null
  const result = checkAttendance(schedule, competition.entry.attendanceStages)
  const outcome = await requestRegistration(config, { action: 'submit', slug, session, name, group: schedule.id, result, scheduleRevision })
  if (outcome.status === 'invalid') return signIn()
  if (outcome.status === 'received' || outcome.status === 'closed') return back()
  return back(outcome.status === 'open' ? 'unavailable' : outcome.status)
}
