import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'

const root = new URL('../', import.meta.url)
const token = 'e'.repeat(64)

function listFrom(env, response = { entries: [] }, status = 200) {
  const result = spawnSync(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '--input-type=module', '--eval', `
    import { registerHooks } from 'node:module'
    registerHooks({ resolve(specifier, context, next) {
      if (['./school-schedule', './competitions', './school-application', './student-auth'].includes(specifier)) {
        return next(specifier + '.ts', context)
      }
      return next(specifier, context)
    } })
    const { listPublishedCompetitions, getPublishedCompetition } = await import('./lib/webpersama-catalog.ts')
    const calls = []
    globalThis.fetch = async (url, options) => {
      calls.push({ url, auth: new Headers(options.headers).get('authorization'), redirect: options.redirect })
      return Response.json(${JSON.stringify(response)}, { status: ${status} })
    }
    const result = process.env.TEST_SLUG ? await getPublishedCompetition(process.env.TEST_SLUG) : await listPublishedCompetitions()
    console.log(JSON.stringify({ result, calls }))
  `], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', VERCEL_ENV: '', VERCEL: '', KATALIS_LOCAL_CATALOG: '', KATALIS_LOCAL_APPLICATION: '', KATALIS_LOCAL_STUDENT: '', KATALIS_STUDENT_LIVE: '', KATALIS_CATALOG_TOKEN: '', KATALIS_STUDENT_TOKEN: '', KATALIS_UI_CRYSTAL_DEMO: '', TEST_SLUG: '', ...env },
  })
  assert.equal(result.status, 0, result.stderr)
  return JSON.parse(result.stdout)
}

test('connected production reads only the fixed Webpersama API with catalog authorization', () => {
  assert.deepEqual(listFrom({ VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: token }), {
    result: { kind: 'ready', entries: [], source: 'production' },
    calls: [{ url: 'https://persama.my.id/api/katalis/v1/lomba', auth: `Bearer ${token}`, redirect: 'error' }],
  })
  const missing = listFrom({ VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: token, TEST_SLUG: 'belum-ada' }, {}, 404)
  assert.equal(missing.result.kind, 'missing')
  assert.equal(missing.calls[0].url, 'https://persama.my.id/api/katalis/v1/lomba/belum-ada')
  assert.equal(listFrom({ VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: token }, {}, 503).result.kind, 'unavailable')
})

test('application mode reads only its loopback catalog without sending the student token', () => {
  const fixture = { NODE_ENV: 'development', KATALIS_LOCAL_APPLICATION: '1', KATALIS_LOCAL_STUDENT: '1', KATALIS_STUDENT_TOKEN: token }
  assert.deepEqual(listFrom(fixture), {
    result: { kind: 'ready', entries: [], source: 'fixture' },
    calls: [{ url: 'http://127.0.0.1:3117/api/katalis/v1/lomba', auth: null, redirect: 'error' }],
  })
  assert.deepEqual(listFrom({ ...fixture, VERCEL_ENV: 'preview' }), { result: { kind: 'disabled' }, calls: [] })
})

test('no cloud credentials or fixtures are used outside their matching environments', () => {
  for (const env of [
    { VERCEL_ENV: 'preview', KATALIS_CATALOG_TOKEN: token, KATALIS_LOCAL_CATALOG: '1' },
    { VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: 'bad' },
    { KATALIS_CATALOG_TOKEN: token, KATALIS_LOCAL_CATALOG: '1' },
    { VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: token, KATALIS_UI_CRYSTAL_DEMO: '1' },
  ]) {
    assert.deepEqual(listFrom(env), { result: { kind: 'disabled' }, calls: [] })
  }
  assert.deepEqual(listFrom({ NODE_ENV: 'development', KATALIS_CATALOG_TOKEN: token, KATALIS_LOCAL_CATALOG: '1' }), {
    result: { kind: 'ready', entries: [], source: 'fixture' },
    calls: [{ url: 'http://127.0.0.1:3101/api/katalis/v1/lomba', auth: null, redirect: 'error' }],
  })
})

test('both catalog fixtures stay hidden on Production even if Webpersama serves them', () => {
  const live = { VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: token }
  const slugs = ['oktan-itb-2027', 'uji-pengajuan-sekolah']
  const result = listFrom(live, { entries: slugs.map(slug => ({ slug })) })
  assert.deepEqual(result.result, { kind: 'ready', entries: [], source: 'production' })
  for (const slug of slugs) assert.deepEqual(listFrom({ ...live, TEST_SLUG: slug }), { result: { kind: 'missing' }, calls: [] })
})

test('invalid optional registration metadata cannot break the catalog', () => {
  const live = { VERCEL_ENV: 'production', KATALIS_CATALOG_TOKEN: token }
  const entry = { slug: 'lomba-resmi', title: 'Contoh lokal', category: 'Sains', summary: 'Info', description: 'Info', organizer: 'Panitia',
    requirements: 'Siswa', fee: null, sourceUrl: 'https://example.test', registrationMode: 'sekolah', registrationUrl: null,
    registrationDeadline: '2027-03-02', attendanceStages: [{ name: 'Final', date: null }] }
  const { result } = listFrom(live, { entries: [{ ...entry, applicationDeadline: 'invalid' }] })
  assert.equal(result.kind, 'ready')
  assert.equal(result.entries[0].applicationDeadline, null)
  const old = { ...entry, registrationMode: 'mandiri', registrationUrl: 'https://example.test/daftar', applicationDeadline: '2027-03-01T12:42' }
  const mixed = listFrom(live, { entries: [old, { ...entry, slug: 'baru' }] }).result
  assert.equal(mixed.entries.length, 2)
  const detail = listFrom({ ...live, TEST_SLUG: old.slug }, old).result.entry
  assert.deepEqual(detail, mixed.entries[0])
  assert.equal(detail.registrationMode, 'sekolah')
  assert.equal(detail.applicationDeadline, null)
  assert.ok(!detail.registrationUrl)
})
