const calendarDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatCalendarDate(date: string) {
  // ISO date-only strings parse at UTC midnight. Format in UTC too, so the
  // displayed calendar day stays fixed regardless of the server's time zone.
  return calendarDateFormatter.format(new Date(date))
}

export function formatCalendarRange(start: string, end: string) {
  return calendarDateFormatter.formatRange(new Date(start), new Date(end))
}

export function isCalendarDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(date)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

const monthFormatter = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export function formatCalendarMonth(month: string) {
  return monthFormatter.format(new Date(`${month}-01`))
}

export function monthView(
  term: { start: string; end: string }, today: string,
  monthQuery?: string | string[], dateQuery?: string | string[],
) {
  const first = term.start.slice(0, 7)
  const last = term.end.slice(0, 7)
  const selected = typeof dateQuery === 'string' && isCalendarDate(dateQuery) &&
    term.start <= dateQuery && dateQuery <= term.end ? dateQuery : undefined
  const todayMonth = today.slice(0, 7)
  const fallback = todayMonth < first ? first : todayMonth > last ? last : todayMonth
  const validMonth = typeof monthQuery === 'string' && isCalendarDate(`${monthQuery}-01`) &&
    first <= monthQuery && monthQuery <= last ? monthQuery : undefined
  const invalidQuery = (monthQuery !== undefined && !validMonth) || (dateQuery !== undefined && !selected)
  const defaultDate = monthQuery === undefined && dateQuery === undefined && term.start <= today && today <= term.end ? today : undefined
  const month = selected?.slice(0, 7) ?? validMonth ?? fallback
  const start = new Date(`${month}-01`)
  const adjacent = (offset: number) => {
    const date = new Date(start)
    date.setUTCMonth(date.getUTCMonth() + offset)
    return date.toISOString().slice(0, 7)
  }
  const end = new Date(start)
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  const cells: (string | null)[] = Array.from({ length: (start.getUTCDay() + 6) % 7 }, () => null)
  for (let day = 1; day <= end.getUTCDate(); day++) cells.push(`${month}-${String(day).padStart(2, '0')}`)
  while (cells.length % 7) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7))
  return { month, weeks, selected: selected ?? defaultDate, invalidQuery, previous: month > first ? adjacent(-1) : undefined, next: month < last ? adjacent(1) : undefined }
}
