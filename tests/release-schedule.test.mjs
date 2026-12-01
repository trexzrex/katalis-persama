import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const schoolScheduleUrl = new URL('../lib/school-schedule.ts', import.meta.url)

function assertScheduleUnavailable(nodeEnv, cwd) {
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', `
    import assert from 'node:assert/strict'
    import { agendaFor, checkAttendance, classGroups } from ${JSON.stringify(schoolScheduleUrl.href)}
    assert.equal(classGroups.length, 0, 'no school groups should be exposed')
    assert.equal(agendaFor('gasal').length, 0)
    assert.equal(agendaFor('genap').length, 0)
    const result = checkAttendance(undefined, [{ date: '2026-11-25' }])
    assert.equal(result.status, 'unknown')
    assert.match(result.dates[0].reason, /data jadwal blok per kelas/i)
  `], { cwd, env: { ...process.env, NODE_ENV: nodeEnv }, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr || result.error?.message)
}

test('a production preview keeps local school schedules out of results', () => {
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
