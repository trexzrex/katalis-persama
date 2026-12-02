export function portalDestination(value: unknown): string | undefined {
  if (typeof value !== 'string') return
  if (value === '/' || value === '/lomba' || value === '/kalender') return value
  const slug = value.slice('/lomba/'.length)
  if (value.startsWith('/lomba/') && slug.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return value
}
