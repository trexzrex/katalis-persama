import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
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

function runScheduleCheck(nodeEnv, cwd, releaseData, script, vercelEnv = '') {
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
    cwd,
    env: {
      ...process.env, NODE_ENV: nodeEnv, KATALIS_PUBLISHED_SCHEDULE: releaseData,
      VERCEL: vercelEnv ? '1' : '', VERCEL_ENV: vercelEnv,
    },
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

function scheduleFixture() {
  const group = {
    id: 'X-U1', grade: 'X', group: 'U1',
    periods: [{ start: '2030-08-05', end: '2030-08-09', label: 'Praktik contoh', block: null }],
  }
  return {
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
  }
}

test('a Vercel Production process checks the published schedule without local files', () => {
  const releaseData = gzipSync(JSON.stringify(scheduleFixture())).toString('base64')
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
    `, 'production')
  } finally {
    rmdirSync(emptyDir)
  }
})

test('a Vercel Preview process ignores a misconfigured schedule variable', () => {
  const releaseData = gzipSync(JSON.stringify(scheduleFixture())).toString('base64')
  runScheduleCheck('production', new URL('..', import.meta.url), releaseData, `
    import assert from 'node:assert/strict'
    import { classGroups, agendaFor } from ${JSON.stringify(schoolScheduleUrl.href)}
    assert.deepEqual(classGroups, [])
    assert.deepEqual(agendaFor('gasal'), [])
  `, 'preview')
})

test('the packer limits publication to gasal and rejects boundary-spanning data', () => {
  const dir = mkdtempSync(join(tmpdir(), 'katalis-pack-'))
  try {
    const dataDir = join(dir, 'lib', 'data')
    mkdirSync(dataDir, { recursive: true })
    mkdirSync(join(dir, 'scripts'))
    const packer = join(dir, 'scripts', 'pack-published-schedule.mjs')
    copyFileSync(new URL('../scripts/pack-published-schedule.mjs', import.meta.url), packer)
    const { blocks, agenda } = scheduleFixture()
    const period = blocks.grades[0].groups[0].periods[0]
    period.cell = 'B3'
    const genap = { start: '2031-01-03', end: '2031-01-08', label: 'Agenda genap' }
    agenda.events.push(genap)
    const pack = () => {
      writeFileSync(join(dataDir, 'blocks-gasal-2026.json'), JSON.stringify(blocks))
      writeFileSync(join(dataDir, 'academic-agenda-2026.json'), JSON.stringify(agenda))
      return spawnSync(process.execPath, [packer], { encoding: 'utf8' })
    }

    const valid = pack()
    assert.equal(valid.status, 0, valid.stderr)
    const published = JSON.parse(gunzipSync(Buffer.from(valid.stdout, 'base64')).toString('utf8'))
    assert.deepEqual(published.agenda.events.map(({ label }) => label), ['Agenda contoh'])
    assert.equal(published.blocks.grades[0].groups[0].periods[0].cell, undefined)

    genap.start = '2030-12-30'
    const spanningEvent = pack()
    assert.notEqual(spanningEvent.status, 0)
    assert.match(spanningEvent.stderr, /agenda.*batas semester gasal/i)
    assert.equal(spanningEvent.stdout, '')

    genap.start = '2031-01-03'
    period.end = '2031-01-01'
    const spanningBlock = pack()
    assert.notEqual(spanningBlock.status, 0)
    assert.match(spanningBlock.stderr, /blok.*batas semester gasal/i)
    assert.equal(spanningBlock.stdout, '')
  } finally {
    rmSync(dir, { recursive: true })
  }
})
