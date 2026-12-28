import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'

test('published calendar isolates requests, includes Genap and fails closed on outage', async t => {
  const original = { ...process.env }
  t.after(() => { process.env = original })
  const semesters = { gasal: { start: '2026-06-01', end: '2027-01-03' }, genap: { start: '2027-01-04', end: '2027-07-05' } }
  const sample = { blocks: { grades: [] }, agenda: { semesters, events: [], labLabels: ['Lab contoh'], missingBlockSchedule: semesters.genap } }
  Object.assign(process.env, { NODE_ENV: 'production', VERCEL_ENV: 'production', VERCEL: '1', KATALIS_CATALOG_TOKEN: 'a'.repeat(64),
    KATALIS_PUBLISHED_SCHEDULE: gzipSync(JSON.stringify(sample)).toString('base64') })
  const date = '2027-01-04'
  const group = { id: 'X-A1', grade: 'X', group: 'A1', periods: [] }
  const published = { agenda: [{ start: date, end: date, label: 'Awal semester' }],
    gasal: Array.from({ length: 50 }, (_, i) => ({ ...group, id: `contoh-${i}` })),
    genap: Array.from({ length: 40 }, (_, i) => ({ ...group, id: i ? `contoh-${i}` : group.id,
      periods: [{ start: date, end: '2027-01-15', label: 'Lab contoh', block: null }] })) }
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ published, version: 1 }))
  const { currentCalendar } = await import('../lib/school-schedule.ts')
  const first = await currentCalendar()
  assert.equal(request.mock.calls[0].arguments[1].cache, 'no-store')
  assert.equal(first.checkAttendance(first.getClassSchedule(group.id), [{ date }]).status, 'conflict')
  request.mock.mockImplementation(async () => new Response(null, { status: 503 }))
  const unavailable = await currentCalendar()
  assert.equal(unavailable.blockSource, null)
  assert.equal(unavailable.checkAttendance(undefined, [{ date }]).status, 'unknown')
  assert.equal(first.calendarBlockPeriods('genap', first.getClassSchedule(group.id)).length, 1)
})
