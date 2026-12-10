import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { isSession, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import { requirePortalAccess } from '../../lib/student-portal'
import { AspirasiPreview } from './preview'

export const metadata: Metadata = { title: 'Aspirasi' }

export default async function AspirasiPage({ searchParams }: {
  searchParams: Promise<{ simulasi?: string | string[] }>
}) {
  // Fixture availability is decided at request time, never during the build.
  await connection()
  const settings = studentAuthConfig()
  if (!settings?.fixture) notFound()
  const showRetry = (await searchParams).simulasi === 'gagal'
  await requirePortalAccess(showRetry ? '/aspirasi?simulasi=gagal' : '/aspirasi')

  const session = (await cookies()).get(studentCookie(settings).name)?.value
  const accountName = isSession(session) ? settings.fixture.accountName?.(session) ?? null : null

  return <AspirasiPreview showRetry={showRetry} accountName={accountName} />
}
