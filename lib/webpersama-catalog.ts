import { cache } from 'react'
import { competitions } from './competitions'
import { CATALOG_TEST_SLUG, isApplicationDeadline } from './competition-registration.ts'
import { isCalendarDate } from './school-schedule'
import { applicationConfig } from './school-application'
import { CRYSTAL_DEMO_SLUG, crystalFixture } from './student-auth'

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
  applicationDeadline: string | null
  attendanceStages: { name: string; date: string | null }[]
}

const productionExcludedSlugs = new Set<unknown>([CATALOG_TEST_SLUG, 'uji-pengajuan-sekolah'])

function isCompetitionSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
    !competitions.some(example => example.slug === value)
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

function parseEntry(entry: unknown): PublishedCompetition | null {
  if (!entry || typeof entry !== 'object') return null
  const {
    slug, title, category, summary, description, organizer, requirements, fee, sourceUrl,
    registrationMode, registrationUrl, registrationDeadline, applicationDeadline, attendanceStages,
  } = entry as Record<string, unknown>
  if (!(isCompetitionSlug(slug) && typeof title === 'string' && typeof category === 'string' && typeof summary === 'string' &&
    typeof description === 'string' && typeof organizer === 'string' && typeof requirements === 'string' &&
    (typeof fee === 'string' || fee === null) && isHttpsLink(sourceUrl) &&
    ((registrationMode === 'mandiri' && isHttpsLink(registrationUrl)) || (registrationMode === 'sekolah' && registrationUrl === null)) &&
    typeof registrationDeadline === 'string' && isCalendarDate(registrationDeadline) &&
    Array.isArray(attendanceStages) && attendanceStages.length > 0 && attendanceStages.length <= 30 && attendanceStages.every(isStage))) return null
  return { slug, title, category, summary, description, organizer, requirements, fee, sourceUrl, registrationMode, registrationUrl,
    registrationDeadline, attendanceStages,
    applicationDeadline: registrationMode === 'sekolah' && isApplicationDeadline(applicationDeadline) ? applicationDeadline : null }
}

async function requestCatalog(slug?: string) {
  const demo = crystalFixture()
  if (process.env.KATALIS_UI_CRYSTAL_DEMO === '1' && !demo) return { kind: 'disabled' } as const
  if (demo && slug !== undefined && slug !== CRYSTAL_DEMO_SLUG) return { kind: 'missing' } as const
  const application = applicationConfig()
  const fixture = application || (process.env.NODE_ENV === 'development' && !process.env.VERCEL_ENV && process.env.KATALIS_LOCAL_CATALOG === '1')
  const token = process.env.KATALIS_CATALOG_TOKEN
  const production = process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV === 'production' && /^[a-f0-9]{64}$/.test(token ?? '')
  if (!demo && !fixture && !production) return { kind: 'disabled' } as const

  const source = demo ? 'crystal-demo' : fixture ? 'fixture' : 'production'
  const base = demo?.origin ?? (application ? 'http://127.0.0.1:3117' : fixture ? 'http://127.0.0.1:3101' : 'https://persama.my.id')
  const path = slug === undefined ? '' : `/${encodeURIComponent(slug)}`
  try {
    const requestService = demo?.request ?? fetch
    const response = await requestService(`${base}/api/katalis/v1/lomba${path}`, {
      headers: production ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(fixture ? 8_000 : 4_000),
    })
    if (response.status === 404 && slug !== undefined) return { kind: 'missing' } as const
    if (response.ok) return { kind: 'ok', source, data: await response.json() as unknown } as const
  } catch {
    // Show a retry message rather than treating an unreachable service as an empty catalog.
  }
  return { kind: 'unavailable' } as const
}

export async function listPublishedCompetitions() {
  const result = await requestCatalog()
  if (result.kind !== 'ok') return result
  const data = result.data as { entries?: unknown } | null
  if (!Array.isArray(data?.entries)) return { kind: 'unavailable' } as const
  const entries: unknown[] = result.source === 'production'
    ? data.entries.filter((entry: unknown) => !(entry && typeof entry === 'object' && 'slug' in entry && productionExcludedSlugs.has(entry.slug)))
    : data.entries
  const parsed = entries.map(parseEntry)
  if (parsed.some(entry => entry === null)) return { kind: 'unavailable' } as const
  if (result.source === 'crystal-demo' && (parsed.length !== 1 || parsed[0]?.slug !== CRYSTAL_DEMO_SLUG)) return { kind: 'unavailable' } as const
  return { kind: 'ready', entries: parsed.filter(entry => entry !== null), source: result.source } as const
}

export const getPublishedCompetition = cache(async (slug: string) => {
  if (!isCompetitionSlug(slug)) return { kind: 'missing' } as const
  if (process.env.VERCEL_ENV === 'production' && productionExcludedSlugs.has(slug)) return { kind: 'missing' } as const
  const result = await requestCatalog(slug)
  if (result.kind !== 'ok') return result
  const entry = parseEntry(result.data)
  if (entry?.slug !== slug) return { kind: 'unavailable' } as const
  return { kind: 'ready', entry, source: result.source } as const
})
