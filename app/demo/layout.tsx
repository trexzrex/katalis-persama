import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { demoConfig } from '../../lib/demo-application'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function DemoLayout({ children }: { children: ReactNode }) {
  if (!demoConfig()) notFound()
  return children
}
