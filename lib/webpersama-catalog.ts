import { cache } from 'react'
import { isCalendarDate } from './school-schedule'

type PublishedCompetition = {
  slug: string
  title: string
  category: string
  summary: string
  description: string
  organizer: string
  requirements: string
  fee: string | null
  sourceUrl: string
  registrationMode: 'mandiri' | 'sekolah'
  registrationUrl: string | null
  registrationDeadline: string
  attendanceStages: { name: string; date: string | null }[]
}

function isCompetitionSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

function isHttpsLink(value: unknown): value is string {
  if (typeof value !== 'string' || !value.startsWith('https://')) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function isStage(stage: unknown): stage is PublishedCompetition['attendanceStages'][number] {
  if (!stage || typeof stage !== 'object') return false
  const { name, date } = stage as Record<string, unknown>
  return typeof name === 'string' && (date === null || (typeof date === 'string' && isCalendarDate(date)))
}

function isEntry(entry: unknown): entry is PublishedCompetition {
  if (!entry || typeof entry !== 'object') return false
  const {
    slug, title, category, summary, description, organizer, requirements, fee, sourceUrl,
    registrationMode, registrationUrl, registrationDeadline, attendanceStages,
  } = entry as Record<string, unknown>
  return isCompetitionSlug(slug) &&
    [title, category, summary, description, organizer, requirements].every(value => typeof value === 'string') &&
    (typeof fee === 'string' || fee === null) && isHttpsLink(sourceUrl) &&
    ((registrationMode === 'mandiri' && isHttpsLink(registrationUrl)) || (registrationMode === 'sekolah' && registrationUrl === null)) &&
    typeof registrationDeadline === 'string' && isCalendarDate(registrationDeadline) &&
    Array.isArray(attendanceStages) && attendanceStages.length > 0 && attendanceStages.every(isStage)
}

async function requestCatalog(slug?: string) {
  if (process.env.NODE_ENV !== 'development' || process.env.KATALIS_LOCAL_CATALOG !== '1') {
    return { kind: 'disabled' } as const
  }

  const path = slug === undefined ? '' : `/${encodeURIComponent(slug)}`
  try {
    const response = await fetch(`http://127.0.0.1:3101/api/katalis/v1/lomba${path}`, {
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8_000),
    })
    if (response.status === 404 && slug !== undefined) return { kind: 'missing' } as const
    if (response.ok) return { kind: 'ok', data: await response.json() as unknown } as const
  } catch {
    // Show a retry message rather than treating an unreachable service as an empty catalog.
  }
  return { kind: 'unavailable' } as const
}

export async function listPublishedCompetitions() {
  const result = await requestCatalog()
  if (result.kind !== 'ok') return result
  const data = result.data as { entries?: unknown } | null
  if (!Array.isArray(data?.entries) || !data.entries.every(isEntry)) return { kind: 'unavailable' } as const
  return { kind: 'ready', entries: data.entries } as const
}

export const getPublishedCompetition = cache(async (slug: string) => {
  if (!isCompetitionSlug(slug)) return { kind: 'missing' } as const
  const result = await requestCatalog(slug)
  if (result.kind !== 'ok') return result
  if (!isEntry(result.data) || result.data.slug !== slug) return { kind: 'unavailable' } as const
  return { kind: 'ready', entry: result.data } as const
})
