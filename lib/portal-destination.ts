import { CRYSTAL_DEMO_SLUG, crystalFixture } from './student-auth'

const crystalPhone = `/lomba/${CRYSTAL_DEMO_SLUG}?simulasi=telepon`

export function portalDestination(value: unknown): string | undefined {
  if (typeof value !== 'string') return
  if (value === '/' || value === '/lomba' || value === '/kalender') return value
  if ((value === '/aspirasi' || value === '/aspirasi?simulasi=gagal') && crystalFixture()) return value
  if ((value === crystalPhone || value === `${crystalPhone}&kelas=X-A1`) && crystalFixture()) return value
  const slug = value.slice('/lomba/'.length)
  if (value.startsWith('/lomba/') && slug.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return value
}
