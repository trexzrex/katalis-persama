import { NextRequest, NextResponse } from 'next/server'
import { DEMO_REVIEW_PATH, demoOriginAllowed, reviewCookie } from '../../../../lib/demo-application'

function response(status: number, location?: string) {
  return new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) } })
}

export async function POST(request: NextRequest) {
  if (!demoOriginAllowed(request.headers.get('origin'), request.headers.get('host'))) return response(403)
  const closed = response(303, DEMO_REVIEW_PATH)
  closed.cookies.set({ ...reviewCookie(), value: '', maxAge: 0 })
  return closed
}
