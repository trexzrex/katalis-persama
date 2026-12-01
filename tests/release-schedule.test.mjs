import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { test } from 'node:test'

const schoolScheduleUrl = new URL('../lib/school-schedule.ts', import.meta.url)

function assertScheduleUnavailable(nodeEnv, cwd) {
  runScheduleCheck(nodeEnv, cwd, '', `
    import assert from 'node:assert/strict'
    import { agendaFor, checkAttendance, classGroups } from ${JSON.stringify(schoolScheduleUrl.href)}
    assert.equal(classGroups.length, 0, 'no school groups should be exposed')
    assert.equal(agendaFor('gasal').length, 0)
    assert.equal(agendaFor('genap').length, 0)
    const result = checkAttendance(undefined, [{ date: '2026-11-25' }])
    assert.equal(result.status, 'unknown')
    assert.match(result.dates[0].reason, /data jadwal blok per kelas/i)
  `)
}

function runScheduleCheck(nodeEnv, cwd, releaseData, script) {
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
    cwd,
    env: { ...process.env, NODE_ENV: nodeEnv, KATALIS_PUBLISHED_SCHEDULE: releaseData },
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr || result.error?.message)
}

test('a production build without publication keeps local school schedules out of results', () => {
  assertScheduleUnavailable('production', new URL('..', import.meta.url))
})

test('a clean checkout works in development without the school files', () => {
  const emptyDir = mkdtempSync(join(tmpdir(), 'katalis-no-schedule-'))
  try {
    assertScheduleUnavailable('development', emptyDir)
  } finally {
    rmdirSync(emptyDir)
  }
})

test('a production build checks the published gasal schedule without local files', () => {
  const group = {
    id: 'X-U1', grade: 'X', group: 'U1',
    periods: [{ start: '2030-08-05', end: '2030-08-09', label: 'Praktik contoh', block: null }],
  }
  const releaseData = gzipSync(JSON.stringify({
    blocks: { source: 'Peta blok contoh', sheet: 'Gasal', year: '2030/2031', grades: [{ grade: 'X', groups: [group] }] },
    agenda: {
      source: 'Kalender contoh', blockVersion: 'Contoh',
      semesters: {
        gasal: { start: '2030-07-01', end: '2030-12-31' },
        genap: { start: '2031-01-01', end: '2031-06-30' },
      },
      missingBlockSchedule: { start: '2031-01-01', end: '2031-06-30' },
      labLabels: ['Praktik contoh'],
      events: [{ start: '2030-08-01', end: '2030-08-01', label: 'Agenda contoh' }],
    },
  })).toString('base64')
  const emptyDir = mkdtempSync(join(tmpdir(), 'katalis-published-schedule-'))
  try {
    runScheduleCheck('production', emptyDir, releaseData, `
      import assert from 'node:assert/strict'
      import { agendaFor, checkAttendance, getClassSchedule } from ${JSON.stringify(schoolScheduleUrl.href)}
      const schedule = getClassSchedule('X-U1')
      const result = checkAttendance(schedule, [{date: '2030-08-07'}, {date: '2031-03-12'}])
      assert.equal(result.status, 'conflict')
      assert.deepEqual(result.dates.map(day => day.status), ['conflict', 'unknown'])
      assert.match(result.dates[1].reason, /jadwal blok per kelas semester genap/i)
      assert.equal(agendaFor('gasal')[0].label, 'Agenda contoh')
      assert.deepEqual(agendaFor('genap'), [])
    `)
  } finally {
    rmdirSync(emptyDir)
  }
})
