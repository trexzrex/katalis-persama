import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { isSession, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import { requirePortalAccess } from '../../lib/student-portal'
import { AspirasiPreview } from './preview'

export const metadata: Metadata = { title: 'Aspirasi' }

export default async function AspirasiPage({ searchParams }: {
  searchParams: Promise<{ simulasi?: string | string[] }>
}) {
  // The page is decided at request time, never during the build.
  await connection()
  const showRetry = (await searchParams).simulasi === 'gagal'
  await requirePortalAccess(showRetry ? '/aspirasi?simulasi=gagal' : '/aspirasi')

  const settings = studentAuthConfig()
  const session = settings ? (await cookies()).get(studentCookie(settings).name)?.value : undefined
  const accountName = settings?.fixture && isSession(session) ? settings.fixture.accountName?.(session) ?? null : null

  return <AspirasiPreview showRetry={showRetry} accountName={accountName} />
}
