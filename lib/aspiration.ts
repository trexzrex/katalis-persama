import type { StudentAuthConfig } from './student-auth'

// A message is stored by Webpersama in the same student database. A failed
// request returns false so the form can ask the student to try again.
export async function submitAspiration(
  config: StudentAuthConfig, session: string, identity: 'tanpa-nama' | 'dengan-nama', message: string,
): Promise<boolean> {
  try {
    const requestService = config.fixture?.request ?? fetch
    const response = await requestService(new URL('aspirasi', config.endpoint).href, {
      method: 'POST',
      headers: { ...(config.fixture ? {} : { Authorization: `Bearer ${config.token}` }), 'Content-Type': 'application/json' },
      body: JSON.stringify({ session, identity: identity === 'dengan-nama' ? 'named' : 'anonymous', message }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return false
    const data: { status?: unknown } | null = await response.json()
    return data?.status === 'received'
  } catch {
    return false
  }
}
