import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { cache } from 'react'
import { portalDestination } from './portal-destination'
import { ACCOUNT_RESULT_ID, isSession, requestStudentAuth, studentAuthConfig, studentCookie } from './student-auth'

export const portalAccess = cache(async () => {
  const settings = studentAuthConfig()
  if (!settings) {
    // Local catalog and schedule fixtures can run without a student backend.
    if (process.env.NODE_ENV === 'development' && !process.env.VERCEL_ENV && process.env.VERCEL !== '1' &&
      process.env.KATALIS_LOCAL_STUDENT !== '1') return 'local'
    return 'unavailable'
  }
  const session = (await cookies()).get(studentCookie(settings).name)?.value
  if (!isSession(session)) return 'signed-out'
  return (await requestStudentAuth(settings, { action: 'session', session })).status
})

export async function requirePortalAccess(path: string) {
  await connection()
  const access = await portalAccess()
  if (access === 'ok' || access === 'local') return
  if (!studentAuthConfig()) notFound()

  const target = portalDestination(path)
  const query = new URLSearchParams()
  if (target) query.set('tujuan', target)
  if (access === 'invalid') query.set('pesan', 'sessionEnded')
  redirect(`/akun${query.size ? `?${query}` : ''}#${ACCOUNT_RESULT_ID}`)
}
