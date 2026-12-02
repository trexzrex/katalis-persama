import { NextRequest, NextResponse } from 'next/server'
import { field, readForm } from '../../../../lib/native-form'
import { DEMO_REVIEW_PATH, demoOriginAllowed, reviewCookie, reviewPassword, reviewToken } from '../../../../lib/demo-application'

function response(status: number, location?: string) {
  return new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store', ...(location && { Location: location }) } })
}

export async function POST(request: NextRequest) {
  const token = reviewToken()
  if (!token) return response(404)
  if (!demoOriginAllowed(request.headers.get('origin'), request.headers.get('host'))) return response(403)

  const submitted = field(await readForm(request), 'sandi')
  if (!reviewPassword(submitted)) {
    return response(303, `${DEMO_REVIEW_PATH}?pesan=invalid`)
  }

  const opened = response(303, DEMO_REVIEW_PATH)
  opened.cookies.set({ ...reviewCookie(), value: token, maxAge: 8 * 60 * 60 })
  return opened
}
