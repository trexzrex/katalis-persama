import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { NextRequest } from 'next/server.js'

registerHooks({ resolve(specifier, context, next) {
  if (specifier === 'next/server') return next('next/server.js', context)
  if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier)) return next(`${specifier}.ts`, context)
  return next(specifier, context)
} })

const local = 'http://127.0.0.1:3116'
const token = 'a'.repeat(64)
const session = 'b'.repeat(64)
const fixture = {
  NODE_ENV: 'development', VERCEL_ENV: undefined, KATALIS_LOCAL_APPLICATION: '1',
  KATALIS_LOCAL_STUDENT: '1', KATALIS_STUDENT_TOKEN: token, KATALIS_CATALOG_TOKEN: undefined,
  VERCEL: undefined, KATALIS_LOCAL_CATALOG: undefined, KATALIS_STUDENT_LIVE: undefined,
}
const formPath = '/akun/pengajuan'
const resultAnchor = '#hasil-pengajuan'
const conflictStages = [
  { name: 'Penyisihan Uji', date: '2099-01-15', outcome: 'conflict', reason: 'lab' },
  { name: 'Final Uji', date: '2099-01-16', outcome: 'unknown', reason: 'uncovered' },
]

function setup(t, overrides = {}) {
  for (const [key, value] of Object.entries({ ...fixture, ...overrides })) {
    const previous = process.env[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
    t.after(() => {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
  }
}

function request(path, fields, { origin = local, cookie = session } = {}) {
  return new NextRequest(`${local}${path}`, {
    method: 'POST', body: new URLSearchParams(fields),
    headers: { Host: new URL(origin).host, Origin: origin, ...(cookie && { Cookie: `katalis-session=${cookie}` }) },
  })
}

const { POST } = await import('../app/akun/pengajuan/kirim/route.ts')
const { applicationConfig, applicationOriginAllowed, requestApplication } = await import('../lib/school-application.ts')

test('application requires both local flags, a student token, and non-Vercel development', async t => {
  setup(t, { VERCEL_ENV: 'production' })
  assert.equal((await POST(request(`${formPath}/kirim`, { kelas: 'uji-a' }))).status, 404)
  for (const flags of [
    { VERCEL_ENV: 'preview' }, { NODE_ENV: 'production' }, { KATALIS_LOCAL_APPLICATION: undefined },
    { KATALIS_LOCAL_STUDENT: undefined }, { KATALIS_STUDENT_TOKEN: undefined }, { VERCEL: '1' },
    { KATALIS_LOCAL_CATALOG: '1' }, { KATALIS_STUDENT_LIVE: '1' },
  ]) assert.equal(applicationConfig({ ...fixture, ...flags }), null)
  assert.ok(applicationConfig(fixture))
})

test('LAN access is opt-in and limited to the private IPv4 form origin', async () => {
  const { applicationOriginAllowed } = await import('../lib/school-application.ts')
  const lan = 'http://192.168.100.8:3116'
  assert.equal(applicationOriginAllowed(lan, '192.168.100.8:3116', {}), false)
  assert.equal(applicationOriginAllowed(lan, '192.168.100.8:3116', { KATALIS_LOCAL_LAN: '1' }), true)
  assert.equal(applicationOriginAllowed(lan, '192.168.100.9:3116', { KATALIS_LOCAL_LAN: '1' }), false)
  assert.equal(applicationOriginAllowed('http://203.0.113.5:3116', '203.0.113.5:3116', { KATALIS_LOCAL_LAN: '1' }), false)
  assert.equal(applicationOriginAllowed('http://192.168.100.8:3117', '192.168.100.8:3117', { KATALIS_LOCAL_LAN: '1' }), false)
  assert.equal(applicationOriginAllowed('http://127.0.0.1:3116', '127.0.0.1:3116', {}), true)
  assert.equal(applicationOriginAllowed(null, '192.168.100.8:3116', { KATALIS_LOCAL_LAN: '1' }), false)
})

test('a LAN request reaches the fixture only when LAN access is enabled', async t => {
  const lan = 'http://192.168.100.8:3116'
  const lanRequest = () => new NextRequest(`${lan}${formPath}/kirim`, {
    method: 'POST', body: new URLSearchParams({ kelas: 'uji-a' }),
    headers: { Host: '192.168.100.8:3116', Origin: lan, Cookie: `katalis-session=${session}` },
  })
  setup(t)
  assert.equal((await POST(lanRequest())).status, 403)
  setup(t, { KATALIS_LOCAL_LAN: '1' })
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'closed' }))
  assert.equal((await POST(lanRequest())).headers.get('Location'), `${formPath}?pesan=closed${resultAnchor}`)
})

test('wrong origin, missing session, and invalid or duplicate class never leave KATALIS', async t => {
  setup(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'open' }))
  assert.equal((await POST(request(`${formPath}/kirim`, { kelas: 'uji-a' }, { origin: 'http://127.0.0.1:3117' }))).status, 403)
  const signedOut = await POST(request(`${formPath}/kirim`, { kelas: 'uji-a' }, { cookie: '' }))
  assert.equal(signedOut.headers.get('Location'), `${formPath}?pesan=invalid${resultAnchor}`)
  for (const fields of [{}, { kelas: 'X-A1' }, [['kelas', 'uji-a'], ['kelas', 'uji-b']]]) {
    const response = await POST(request(`${formPath}/kirim`, fields))
    assert.equal(response.status, 303)
    assert.equal(response.headers.get('Location'), `${formPath}?pesan=group${resultAnchor}`)
  }
  assert.equal(service.mock.callCount(), 0)
})

test('submit sends only fixture slug, class and session to fixed loopback service; refresh checks persisted status', async t => {
  setup(t)
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:3117/api/katalis/v1/pengajuan')
    assert.equal(new Headers(init.headers).get('Authorization'), `Bearer ${token}`)
    assert.equal(init.cache, 'no-store')
    assert.equal(init.redirect, 'error')
    calls.push(JSON.parse(init.body))
    return Response.json({ status: 'saved', group: 'uji-b', outcome: 'conflict', stages: conflictStages })
  })
  const response = await POST(request(`${formPath}/kirim`, { kelas: 'uji-a', slug: 'lomba-lain', outcome: 'clear' }))
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), `${formPath}${resultAnchor}`)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  assert.deepEqual(await requestApplication(applicationConfig(), { action: 'status', session }), {
    status: 'saved', group: 'uji-b', outcome: 'conflict', stages: conflictStages,
  })
  assert.deepEqual(calls, [
    { action: 'submit', session, group: 'uji-a', slug: 'uji-pengajuan-sekolah' },
    { action: 'status', session, slug: 'uji-pengajuan-sekolah' },
  ])
})

test('failed or malformed saves never redirect as received and keep a valid group for retry', async t => {
  setup(t)
  const service = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  for (const invalid of [
    new Response(null, { status: 503 }), Response.json({ status: 'saved' }),
    Response.json({ status: 'saved', group: 'uji-a', outcome: 'approved' }), Response.json({ status: 'open' }),
    Response.json({ status: 'saved', group: 'uji-b', outcome: 'conflict', stages: [] }),
    Response.json({ status: 'saved', group: 'uji-b', outcome: 'conflict', stages: [{ ...conflictStages[0], date: '2099-02-29' }, conflictStages[1]] }),
  ]) {
    service.mock.mockImplementation(async () => invalid)
    const response = await POST(request(`${formPath}/kirim`, { kelas: 'uji-a' }))
    assert.equal(response.headers.get('Location'), `${formPath}?pesan=unavailable&kelas=uji-a${resultAnchor}`)
  }
  service.mock.mockImplementation(async () => Response.json({ status: 'closed' }))
  const closed = await POST(request(`${formPath}/kirim`, { kelas: 'uji-a' }))
  assert.equal(closed.headers.get('Location'), `${formPath}?pesan=closed${resultAnchor}`)
})

test('open form requires a valid calendar date for the internal deadline', async t => {
  setup(t)
  const status = () => requestApplication(applicationConfig(), { action: 'status', session })
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'open', deadline: '2099-02-29' }))
  assert.deepEqual(await status(), { status: 'unavailable' })
  service.mock.mockImplementation(async () => Response.json({ status: 'open', deadline: '2099-01-05' }))
  assert.deepEqual(await status(), { status: 'open', deadline: '2099-01-05' })
})

test('when signing in from local application only, return to the fixed form and keep the account cookie scoped', async t => {
  setup(t)
  const { POST: login } = await import('../app/akun/tindakan/[action]/route.ts')
  const path = '/akun/tindakan/masuk'
  const context = { params: Promise.resolve({ action: 'masuk' }) }
  const fields = { nis: '000123', password: '000123' }
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }))
  const success = await login(request(path, { ...fields, lanjut: 'pengajuan' }), context)
  assert.equal(success.headers.get('Location'), `${formPath}${resultAnchor}`)
  assert.equal(success.cookies.get('katalis-session').path, '/akun')
  const other = await login(request(path, { ...fields, lanjut: '//example.test' }), context)
  assert.equal(other.headers.get('Location'), '/akun#hasil-akun')
  service.mock.mockImplementation(async () => Response.json({ status: 'invalid' }))
  const failure = await login(request(path, { ...fields, lanjut: 'pengajuan' }), context)
  assert.equal(failure.headers.get('Location'), '/akun?pesan=invalid&lanjut=pengajuan#hasil-akun')
})

test('production test flow needs its own flag and only accepts the public KATALIS origin', async t => {
  setup(t, {
    NODE_ENV: 'production', VERCEL_ENV: 'production', VERCEL: '1',
    KATALIS_APPLICATION_TEST: '1', KATALIS_STUDENT_LIVE: '1',
    KATALIS_LOCAL_APPLICATION: undefined, KATALIS_LOCAL_STUDENT: undefined, KATALIS_LOCAL_CATALOG: undefined,
  })
  const config = applicationConfig()
  assert.equal(config?.endpoint, 'https://persama.my.id/api/katalis/v1/pengajuan')
  assert.equal(config?.auth.secure, true)
  assert.equal(applicationOriginAllowed('https://katalis-persama.vercel.app', 'katalis-persama.vercel.app'), true)
  assert.equal(applicationOriginAllowed('https://katalis-persama.vercel.app', 'evil.test'), false)
  assert.equal(applicationOriginAllowed('https://evil.test', 'katalis-persama.vercel.app'), false)
  assert.equal(applicationConfig({ NODE_ENV: 'production', VERCEL_ENV: 'production', KATALIS_APPLICATION_TEST: '0' }), null)
})
