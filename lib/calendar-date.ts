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
