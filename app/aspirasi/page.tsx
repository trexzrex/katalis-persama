import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { isAccountName, isSession, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import { portalSession, requirePortalAccess } from '../../lib/student-portal'
import { AspirasiPreview } from './preview'

export const metadata: Metadata = { title: 'Aspirasi' }

export default async function AspirasiPage({ searchParams }: {
  searchParams: Promise<{ simulasi?: string | string[] }>
}) {
  // The page is decided at request time, never during the build.
  await connection()
  const showRetry = (await searchParams).simulasi === 'gagal'
  await requirePortalAccess(showRetry ? '/aspirasi?simulasi=gagal' : '/aspirasi')

  // The fixture can supply a name on its own; the live account service returns
  // the roster name in the same session reply that already proves access.
  const settings = studentAuthConfig()
  const session = settings ? (await cookies()).get(studentCookie(settings).name)?.value : undefined
  const fixtureName = settings?.fixture && isSession(session) ? settings.fixture.accountName?.(session) : null
  const accountName = isAccountName(fixtureName) ? fixtureName : (await portalSession()).name

  return <AspirasiPreview showRetry={showRetry} accountName={accountName} />
}
