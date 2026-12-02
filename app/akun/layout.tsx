import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { studentAuthConfig } from '../../lib/student-auth'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function StudentAccountLayout({ children }: { children: ReactNode }) {
  if (!studentAuthConfig()) notFound()
  return children
}
