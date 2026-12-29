import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { NextRequest } from 'next/server.js'

// Node's TS loader needs explicit extensions. Next resolves them in the app.
registerHooks({ resolve(specifier, context, next) {
  if (specifier === 'next/server') return next('next/server.js', context)
  if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier)) {
    return next(`${specifier}.ts`, context)
  }
  return next(specifier, context)
} })

const local = 'http://127.0.0.1:3116'
const production = 'https://katalis-persama.vercel.app'
const token = 'a'.repeat(64)
const session = 'b'.repeat(64)
const development = { NODE_ENV: 'development', VERCEL_ENV: undefined, KATALIS_LOCAL_STUDENT: '1', KATALIS_STUDENT_TOKEN: token }
const live = { NODE_ENV: 'production', VERCEL_ENV: 'production', KATALIS_STUDENT_LIVE: '1', KATALIS_LOCAL_STUDENT: undefined }

function setEnvironment(t, overrides = {}) {
  for (const [key, value] of Object.entries({ KATALIS_UI_CRYSTAL_DEMO: undefined, KATALIS_CATALOG_TOKEN: undefined, KATALIS_STUDENT_LIVE: undefined, NODE_TLS_REJECT_UNAUTHORIZED: undefined, ...development, ...overrides })) {
    const before = process.env[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
    t.after(() => {
      if (before === undefined) delete process.env[key]
      else process.env[key] = before
    })
  }
}

async function submit(action, { origin = local, host = local, cookie, fields = {}, ip, enhanced } = {}) {
  const { POST } = await import('../app/akun/tindakan/[action]/route.ts')
  const headers = new Headers()
  if (enhanced) headers.set('Accept', 'application/json')
  if (origin) headers.set('Origin', origin)
  if (cookie) headers.set('Cookie', cookie)
  if (ip) headers.set('x-vercel-forwarded-for', ip)
  return POST(new NextRequest(`${host}/akun/tindakan/${action}`, {
    method: 'POST', headers, body: new URLSearchParams(fields),
  }), { params: Promise.resolve({ action }) })
}

test('phone removal requires one confirmation and sends no phone data', async t => {
  setEnvironment(t)
  const cookie = `katalis-session=${session}`
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok' }))
  for (const fields of [{}, { konfirmasi: 'no' }, [['konfirmasi','hapus'],['konfirmasi','hapus']]]) {
    const result = await submit('hapus-telepon', { cookie, fields })
    assert.equal(result.headers.get('location'), '/akun/kelola/telepon?pesan=konfirmasiHapus')
  }
  const fields = { konfirmasi: 'hapus' }
  assert.match((await submit('hapus-telepon', { fields })).headers.get('location'), /sessionEnded/)
  assert.equal(service.mock.callCount(), 0)
  const result = await submit('hapus-telepon', { cookie, fields, enhanced: true })
  assert.equal(result.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await result.json(), { location: '/akun/kelola/telepon?pesan=teleponDihapus' })
  assert.deepEqual(JSON.parse(service.mock.calls[0].arguments[1].body), { action: 'remove-phone', session, confirmed: true })
})

test('enhanced login retains the session cookie and exposes only the destination', async t => {
  setEnvironment(t)
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }))
  const result = await submit('masuk', { enhanced: true, fields: { nis: '001', password: 'fixture' } })
  assert.match(result.headers.get('set-cookie'), /katalis-session=.*HttpOnly/i)
  assert.deepEqual(await result.json(), { location: '/akun#hasil-akun' })
})

test('account routes are disabled unless token and environment both permit student accounts', async t => {
  const { studentAuthConfig } = await import('../lib/student-auth.ts')
  setEnvironment(t, { KATALIS_STUDENT_TOKEN: undefined })
  assert.equal((await submit('masuk')).status, 404)
  assert.equal(studentAuthConfig({ ...development, KATALIS_STUDENT_TOKEN: `${token} ` }), null)
  assert.equal(studentAuthConfig({ ...development, VERCEL_ENV: 'preview' }), null)
  assert.equal(studentAuthConfig({ ...development, VERCEL_ENV: 'production' }), null)
  assert.equal(studentAuthConfig({ ...development, KATALIS_LOCAL_STUDENT: undefined }), null)
  assert.equal(studentAuthConfig({ ...development, NODE_ENV: 'production' }), null)
  assert.equal(studentAuthConfig({ ...development, ...live, KATALIS_STUDENT_LIVE: undefined }), null)
  assert.equal(studentAuthConfig({ ...development, ...live, KATALIS_STUDENT_LIVE: '0' }), null)
})

test('mutations reject missing, opaque, or wrong Origin regardless of request host', async t => {
  setEnvironment(t)
  for (const origin of ['', 'null', 'https://example.test', `${local}/`, `${local}, https://example.test`]) {
    const response = await submit('masuk', { origin, host: 'https://example.test' })
    assert.equal(response.status, 403)
    assert.equal(response.headers.has('Set-Cookie'), false)
  }
})

test('live account routes require verified TLS', async t => {
  setEnvironment(t, { ...live, NODE_TLS_REJECT_UNAUTHORIZED: '0' })
  assert.equal((await submit('masuk', { origin: production })).status, 404)
})

test('CRYSTAL flag alone cannot connect sign-in to live accounts', async t => {
  setEnvironment(t, { ...live, KATALIS_UI_CRYSTAL_DEMO: '1', VERCEL: undefined })
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }))
  const response = await submit('masuk', { origin: production, ip: '203.0.113.7', fields: { nis: '000101', password: '000101' } })
  assert.equal(response.status, 404)
  assert.equal(service.mock.callCount(), 0)
})

for (const [description, overrides] of [
  ['uppercase student token', { KATALIS_STUDENT_TOKEN: token.toUpperCase() }],
  ['reused catalog token', { KATALIS_CATALOG_TOKEN: token }],
  ['enabled local flag', { KATALIS_LOCAL_STUDENT: '1' }],
]) {
  test(`live account routes reject: ${description}`, async t => {
    setEnvironment(t, { ...live, ...overrides })
    assert.equal((await submit('masuk', { origin: production })).status, 404)
  })
}

test('locally malformed credentials never reach Webpersama', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'invalid' }))
  for (const fields of [{}, { nis: 'bukan-nis', password: 'sandi contoh' },
    { nis: '012345', password: '' }, { nis: '012345', password: 'x'.repeat(73) }]) {
    const login = await submit('masuk', { fields })
    assert.equal(login.headers.get('Location'), '/akun?pesan=invalid#hasil-akun')
    assert.equal(login.headers.has('Set-Cookie'), false)
  }
  assert.equal(service.mock.callCount(), 0)
})

test('a NIS longer than 20 digits never reaches Webpersama', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'invalid' }))
  const tooLong = '0'.repeat(21)
  assert.equal((await submit('masuk', { fields: { nis: tooLong, password: 'test password' } })).status, 303)
  assert.equal(service.mock.callCount(), 0)
})

test('login sends NIS and password to Webpersama, then stores the session cookie', async t => {
  setEnvironment(t)
  const nis = '123456'
  const password = 'SandiBaru123'
  const fields = { nis, password }
  const service = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(new Headers(init.headers).get('authorization'), `Bearer ${token}`)
    assert.deepEqual(JSON.parse(init.body), { action: 'login', nis, password, ip: '127.0.0.1' })
    return Response.json({ status: 'ok', session })
  })
  const response = await submit('masuk', { fields })
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), '/akun#hasil-akun')
  const cookie = response.cookies.get('katalis-session')
  assert.equal(cookie.value, session)
  assert.equal(cookie.httpOnly, true)
  assert.equal(cookie.sameSite, 'strict')
  assert.equal(cookie.path, '/')
  assert.doesNotMatch(response.headers.get('Set-Cookie'), /;\s*Secure\b/i)
  assert.equal(service.mock.callCount(), 1)
})

test('password change needs the signed-in session and rejects bad input before Webpersama', async t => {
  setEnvironment(t)
  const current = '123456'
  const next = 'SandiBaru123'
  const service = t.mock.method(globalThis, 'fetch', async (_url, init) => {
    assert.deepEqual(JSON.parse(init.body), { action: 'password', session, current, next })
    return Response.json({ status: 'ok' })
  })
  const cookie = `katalis-session=${session}`
  const back = (pesan) => `/akun/kelola/sandi?pesan=${pesan}`

  assert.equal((await submit('sandi', { fields: {} })).headers.get('Location'), '/akun?pesan=sessionEnded#hasil-akun')
  assert.equal((await submit('sandi', { cookie, fields: { current, next: '1234567', confirm: '1234567' } })).headers.get('Location'), back('sandiPendek'))
  assert.equal((await submit('sandi', { cookie, fields: { current, next, confirm: 'sandi lain' } })).headers.get('Location'), back('sandiBeda'))
  assert.equal((await submit('sandi', { cookie, fields: { current: next, next, confirm: next } })).headers.get('Location'), back('sandiSama'))
  assert.equal((await submit('sandi', { cookie, fields: { current: '', next, confirm: next } })).headers.get('Location'), back('sandiLama'))
  assert.equal(service.mock.callCount(), 0)

  const changed = await submit('sandi', { cookie, fields: { current, next, confirm: next } })
  assert.equal(changed.headers.get('Location'), '/akun/kelola/sandi?pesan=sandiBerubah')
  assert.equal(service.mock.callCount(), 1)

  service.mock.mockImplementation(async () => Response.json({ status: 'wrong-password' }))
  assert.equal((await submit('sandi', { cookie, fields: { current: 'salah', next, confirm: next } })).headers.get('Location'), back('sandiLama'))
})

test('production session cookie is Secure and host-only; redirect cannot follow request host', async t => {
  setEnvironment(t, { ...live, KATALIS_CATALOG_TOKEN: 'c'.repeat(64) })
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }))
  const response = await submit('masuk', { origin: production, host: 'https://example.test', ip: '203.0.113.7', fields: { nis: '123456', password: '123456' } })
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), '/akun#hasil-akun')
  const cookie = response.cookies.get('__Host-katalis-session')
  assert.equal(cookie.secure, true)
  assert.equal(cookie.domain, undefined)
  assert.equal(cookie.path, '/')
  assert.equal(cookie.sameSite, 'strict')
  assert.equal(service.mock.callCount(), 1)
})

test('backend requests use fixed endpoints, never follow redirects, and reject malformed responses', async t => {
  const { requestStudentAuth, studentAuthConfig } = await import('../lib/student-auth.ts')
  for (const [env, endpoint] of [
    [development, 'http://127.0.0.1:3117/api/katalis/v1/akun'],
    [{ ...development, ...live }, 'https://persama.my.id/api/katalis/v1/akun'],
  ]) {
    const mockFetch = t.mock.method(globalThis, 'fetch', async (url, init) => {
      assert.equal(url, endpoint)
      assert.equal(init.method, 'POST')
      assert.equal(init.redirect, 'error')
      assert.equal(init.cache, 'no-store')
      assert.equal(new Headers(init.headers).get('authorization'), `Bearer ${token}`)
      assert.deepEqual(JSON.parse(init.body), { action: 'session', session })
      return Response.json({ status: 'ok', name: 'PRIVATE' })
    })
    assert.deepEqual(await requestStudentAuth(studentAuthConfig(env), { action: 'session', session }), { status: 'ok' })
    assert.equal(mockFetch.mock.callCount(), 1)
    mockFetch.mock.restore()
  }
  const config = studentAuthConfig(development)
  const mockFetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }, { status: 502 }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'unavailable' })
  mockFetch.mock.mockImplementation(async () => Response.json({ status: 'success' }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'unavailable' })
  mockFetch.mock.mockImplementation(async () => { throw new Error('upstream detail') })
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'unavailable' })
})

test('session replies may carry the roster name for display, but never raw markup', async t => {
  const { requestStudentAuth, studentAuthConfig } = await import('../lib/student-auth.ts')
  const config = studentAuthConfig(development)
  const mockFetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', officialName: 'Siswa Uji' }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'ok', officialName: 'Siswa Uji' })
  for (const officialName of [undefined, null, '', '   ', 'Nama\nBaru', 'Nama\u202Eterbalik', 42, 'x'.repeat(121)]) {
    mockFetch.mock.mockImplementation(async () => Response.json({ status: 'ok', officialName }))
    assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'ok' },
      `unsafe name ${JSON.stringify(officialName)} is dropped`)
  }
  mockFetch.mock.mockImplementation(async () => Response.json({ status: 'invalid', officialName: 'Siswa Uji' }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'invalid' })
})

test('session replies keep only a well-formed phone number', async t => {
  const { requestStudentAuth, studentAuthConfig, isPhone, maskPhone } = await import('../lib/student-auth.ts')
  const config = studentAuthConfig(development)
  const mockFetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', phone: '0812 3456 7890' }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'ok', phone: '0812 3456 7890' })
  for (const phone of [undefined, null, '', '123', '0812\n3456', 81234567890]) {
    mockFetch.mock.mockImplementation(async () => Response.json({ status: 'ok', phone }))
    assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'ok' })
  }
  assert.equal(isPhone('+62 812-3456-7890'), true)
  assert.equal(maskPhone('0812 3456 7890'), '•••• 7890')
})

test('production login IP comes only from Vercel forwarding; development uses loopback', async () => {
  const { studentAuthConfig, studentIp } = await import('../lib/student-auth.ts')
  const config = studentAuthConfig({ ...development, ...live })
  const headers = new Headers({ 'x-forwarded-for': '198.51.100.4', 'x-real-ip': '198.51.100.4' })
  assert.equal(studentIp(config, headers), null)
  headers.set('x-vercel-forwarded-for', '2001:db8::1')
  assert.equal(studentIp(config, headers), '2001:db8::1')
  headers.set('x-vercel-forwarded-for', '2001:db8::1, 198.51.100.4')
  assert.equal(studentIp(config, headers), null)
  assert.equal(studentIp(studentAuthConfig(development), headers), '127.0.0.1')
})

test('logout revokes the backend session and deletes the browser copy even on service failure', async t => {
  setEnvironment(t)
  const fetchMock = t.mock.method(globalThis, 'fetch', async (_url, init) => {
    assert.deepEqual(JSON.parse(init.body), { action: 'logout', session })
    return Response.json({ status: 'ok' })
  })
  const cookie = `katalis-session=${session}`
  const success = await submit('keluar', { cookie })
  assert.equal(success.headers.get('Location'), '/akun?pesan=logout#hasil-akun')
  assert.equal(success.cookies.get('katalis-session').maxAge, 0)
  fetchMock.mock.mockImplementation(async () => new Response(null, { status: 503 }))
  const failed = await submit('keluar', { cookie })
  assert.equal(failed.headers.get('Location'), '/akun?pesan=unavailable#hasil-akun')
  assert.equal(failed.cookies.get('katalis-session').maxAge, 0)
})

test('the retired password change action cannot change an account', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok' }))
  for (const action of ['ubah-sandi', 'ubah-sandi-awal']) {
    const response = await submit(action, {
      cookie: `katalis-session=${session}`, fields: { currentPassword: '012345', newPassword: '654321' },
    })
    assert.equal(response.status, 404)
    assert.equal(response.headers.has('Set-Cookie'), false)
  }
  assert.equal(service.mock.callCount(), 0)
})
