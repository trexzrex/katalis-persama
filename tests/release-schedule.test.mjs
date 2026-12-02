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

test('Genap examples copy weekly blocks, never school events or official conflict results', () => {
  const data = scheduleFixture()
  data.blocks.grades[0].groups[0].periods.push(
    { start: '2030-08-12', end: '2030-08-16', label: 'LIBUR SEMESTER', block: null },
    { start: '2030-08-19', end: '2030-08-23', label: 'T 2', block: 'Blok 2' },
  )
  runScheduleCheck('production', new URL('..', import.meta.url), gzipSync(JSON.stringify(data)).toString('base64'), `
    import assert from 'node:assert/strict'
    import { agendaFor, blockAt, calendarBlockPeriods, checkAttendance, getClassSchedule } from ${JSON.stringify(schoolScheduleUrl.href)}
    const group = getClassSchedule('X-U1')
    assert.deepEqual(calendarBlockPeriods('genap', group).map(({ start, end, label }) => [start, end, label]), [
      ['2031-01-06', '2031-01-10', 'Praktik contoh'], ['2031-01-20', '2031-01-24', 'T 2'],
    ])
    assert.equal(blockAt(group, '2031-01-07'), undefined)
    assert.equal(checkAttendance(group, [{ date: '2031-01-07' }]).status, 'unknown')
    assert.deepEqual(agendaFor('genap'), [])
    assert.equal(calendarBlockPeriods('gasal', group)[1].label, 'LIBUR SEMESTER')
    assert.deepEqual(calendarBlockPeriods('genap'), [])
  `, 'production')
})

test('calendar labels source disagreement only on the overlapping dates and in the applicable semester', () => {
  const data = scheduleFixture()
  data.agenda.events.push({ start: '2030-08-07', end: '2030-08-12', label: 'Libur semester contoh' })
  const releaseData = gzipSync(JSON.stringify(data)).toString('base64')
  runScheduleCheck('production', new URL('..', import.meta.url), releaseData, `
    import assert from 'node:assert/strict'
    import * as schedule from ${JSON.stringify(schoolScheduleUrl.href)}
    const group = schedule.getClassSchedule('X-U1')
    const dates = ranges => ranges.map(({start, end}) => [start, end])
    assert.deepEqual(dates(schedule.scheduleDisagreements('gasal', group)), [['2030-08-07','2030-08-09']])
    assert.deepEqual(dates(schedule.scheduleDisagreements('gasal')), [['2030-08-07','2030-08-09']])
    assert.deepEqual(schedule.scheduleDisagreements('genap', group), [])
    assert.equal(schedule.checkAttendance(group, [{date:'2030-08-07'}]).status, 'unknown')
    assert.equal(schedule.checkAttendance(group, [{date:'2030-08-06'}]).status, 'conflict')
  `, 'production')
})

test('an unfiltered agenda does not present a group-specific disagreement as school-wide', () => {
  const data = scheduleFixture()
  data.agenda.events.push({ start: '2030-08-07', end: '2030-08-12', label: 'Libur semester contoh' })
  data.blocks.grades[0].groups.push({
    id: 'X-U2', grade: 'X', group: 'U2',
    periods: [{ start: '2030-08-07', end: '2030-08-12', label: 'LIBUR SEMESTER', block: null }],
  })
  runScheduleCheck('production', new URL('..', import.meta.url), gzipSync(JSON.stringify(data)).toString('base64'), `
    import assert from 'node:assert/strict'
    import * as schedule from ${JSON.stringify(schoolScheduleUrl.href)}
    assert.deepEqual(schedule.scheduleDisagreements('gasal'), [])
    assert.equal(schedule.scheduleDisagreements('gasal', schedule.getClassSchedule('X-U1')).length, 1)
  `, 'production')
})

test('the month view bounds navigation and date selection to the requested semester', async () => {
  const calendar = await import('../lib/calendar-date.ts')
  const term = { start: '2032-01-04', end: '2032-06-28' }
  const january = calendar.monthView(term, '2031-12-31', '2032-99', '2031-12-31')
  assert.equal(january.month, '2032-01')
  assert.equal(january.previous, undefined)
  assert.equal(january.next, '2032-02')
  assert.equal(january.selected, undefined)
  assert.equal(january.invalidQuery, true)
  const leapDay = calendar.monthView(term, '2032-01-10', undefined, '2032-02-29')
  assert.equal(leapDay.selected, '2032-02-29')
  assert.equal(leapDay.invalidQuery, false)
  assert.equal(leapDay.month, '2032-02')
  assert.equal(leapDay.weeks.flat().filter(Boolean).length, 29)
  assert.equal(leapDay.weeks[0][0], null)
  assert.equal(leapDay.weeks[0][6], '2032-02-01')
  const june = calendar.monthView(term, '2032-01-10', '2032-06', '2032-06-29')
  assert.equal(june.selected, undefined)
  assert.equal(june.next, undefined)
  assert.equal(june.invalidQuery, true)
  assert.equal(calendar.monthView(term, '2031-12-31').invalidQuery, false)
  assert.equal(calendar.monthView(term, '2032-03-01', ['2032-02', '2032-03']).invalidQuery, true)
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
