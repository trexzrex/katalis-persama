import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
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
  for (const [key, value] of Object.entries({ KATALIS_CATALOG_TOKEN: undefined, KATALIS_STUDENT_LIVE: undefined, NODE_TLS_REJECT_UNAUTHORIZED: undefined, ...development, ...overrides })) {
    const before = process.env[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
    t.after(() => {
      if (before === undefined) delete process.env[key]
      else process.env[key] = before
    })
  }
}

async function submit(action, { origin = local, host = local, cookie, fields = {} } = {}) {
  const { POST } = await import('../app/akun/tindakan/[action]/route.ts')
  const headers = new Headers()
  if (origin) headers.set('Origin', origin)
  if (cookie) headers.set('Cookie', cookie)
  return POST(new NextRequest(`${host}/akun/tindakan/${action}`, {
    method: 'POST', headers, body: new URLSearchParams(fields),
  }), { params: Promise.resolve({ action }) })
}

test('start is disabled unless token and environment both permit student accounts', async t => {
  const { studentAuthConfig } = await import('../lib/student-auth.ts')
  setEnvironment(t, { KATALIS_STUDENT_TOKEN: undefined })
  assert.equal((await submit('mulai')).status, 404)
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
    const response = await submit('mulai', { origin, host: 'https://example.test' })
    assert.equal(response.status, 403)
    assert.equal(response.headers.has('Set-Cookie'), false)
  }
})

test('start makes a timestamped browser-only proof without contacting account service', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'waiting' }))
  const started = Math.floor(Date.now() / 1000)
  const response = await submit('mulai')
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), '/akun/aktivasi#hasil-akun')
  const cookie = response.cookies.get('katalis-activation')
  assert.match(cookie.value, /^[0-9a-f]{64}$/)
  assert.ok(Number.parseInt(cookie.value.slice(0, 8), 16) >= started)
  assert.ok(Number.parseInt(cookie.value.slice(0, 8), 16) <= Math.floor(Date.now() / 1000))
  assert.notEqual(cookie.value, (await submit('mulai')).cookies.get('katalis-activation').value)
  assert.equal(cookie.maxAge, 600)
  assert.equal(cookie.httpOnly, true)
  assert.equal(cookie.sameSite, 'strict')
  assert.equal(cookie.path, '/akun')
  assert.doesNotMatch(response.headers.get('Set-Cookie'), /;\s*Secure\b/i)
  assert.equal(cookie.domain, undefined)
  assert.match(response.headers.get('Cache-Control'), /no-store/)
  assert.equal(await response.text(), '')
  assert.equal(service.mock.callCount(), 0)
})

test('live account routes require verified TLS', async t => {
  setEnvironment(t, { ...live, NODE_TLS_REJECT_UNAUTHORIZED: '0' })
  assert.equal((await submit('mulai', { origin: production })).status, 404)
})

for (const [description, overrides] of [
  ['uppercase student token', { KATALIS_STUDENT_TOKEN: token.toUpperCase() }],
  ['reused catalog token', { KATALIS_CATALOG_TOKEN: token }],
  ['enabled local flag', { KATALIS_LOCAL_STUDENT: '1' }],
]) {
  test(`live account routes reject: ${description}`, async t => {
    setEnvironment(t, { ...live, ...overrides })
    assert.equal((await submit('mulai', { origin: production })).status, 404)
  })
}

test('production proof cookie is Secure and host-only; redirect cannot follow request host', async t => {
  setEnvironment(t, { ...live, KATALIS_CATALOG_TOKEN: 'c'.repeat(64) })
  const response = await submit('mulai', { origin: production, host: 'https://example.test' })
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), '/akun/aktivasi#hasil-akun')
  const cookie = response.cookies.get('__Host-katalis-activation')
  assert.equal(cookie.secure, true)
  assert.equal(cookie.domain, undefined)
  assert.equal(cookie.path, '/')
  assert.equal(cookie.sameSite, 'strict')
})

test('approval reference is the grouped truncated hash; stale/future/malformed proofs are rejected', async () => {
  const { activationProof, activationReference } = await import('../lib/student-auth.ts')
  const now = 2_000_000_000
  const proofAt = second => second.toString(16).padStart(8, '0') + 'a'.repeat(56)
  const proof = proofAt(now)
  const digest = createHash('sha256').update(`katalis-activation:${proof}`).digest('hex').slice(0, 16)
  assert.equal(activationReference(proof), digest.match(/.{4}/g).join(' '))
  assert.equal(activationProof(proof, now), proof)
  assert.equal(activationProof(proofAt(now - 599), now), proofAt(now - 599))
  assert.equal(activationProof(proofAt(now - 600), now), null)
  assert.equal(activationProof(proofAt(now + 31), now), null)
  assert.equal(activationProof(proof.toUpperCase(), now), null)
  assert.equal(activationProof(proof + '\n', now), null)
})

test('expired proof cannot be checked or used for activation', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'waiting' }))
  const cookie = `katalis-activation=${'a'.repeat(64)}`
  for (const action of ['cek', 'aktifkan']) {
    const response = await submit(action, { cookie })
    assert.equal(response.headers.get('Location'), '/akun/aktivasi?pesan=expired#hasil-akun')
    assert.equal(response.cookies.get('katalis-activation').maxAge, 0)
  }
  assert.equal(service.mock.callCount(), 0)
})

test('missing and invalid credentials do not leave KATALIS or appear in redirect', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'invalid' }))
  const started = await submit('mulai')
  const cookie = `katalis-activation=${started.cookies.get('katalis-activation').value}`
  for (const fields of [{}, { nis: 'bukan-nis', password: 'contoh sandi tidak sah' }]) {
    const login = await submit('masuk', { fields })
    assert.equal(login.headers.get('Location'), '/akun?pesan=invalid#hasil-akun')
    assert.equal(login.headers.has('Set-Cookie'), false)
  }
  const activation = await submit('aktifkan', { cookie, fields: { newPassword: 'terlalu pendek' } })
  assert.equal(activation.headers.get('Location'), '/akun/aktivasi?cek=1&pesan=activationInvalid#hasil-akun')
  assert.equal(activation.headers.has('Set-Cookie'), false)
  assert.equal(service.mock.callCount(), 0)
})

test('a NIS longer than 20 digits never reaches Webpersama', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'invalid' }))
  const tooLong = '0'.repeat(21)
  const started = await submit('mulai')
  const cookie = `katalis-activation=${started.cookies.get('katalis-activation').value}`
  assert.equal((await submit('masuk', { fields: { nis: tooLong, password: 'test password' } })).status, 303)
  assert.equal((await submit('aktifkan', { cookie, fields: { nis: tooLong, initialPassword: tooLong, newPassword: 'test replacement password' } })).status, 303)
  assert.equal(service.mock.callCount(), 0)
})

test('backend requests use fixed endpoints, never follow redirects, and reject malformed responses', async t => {
  const { requestStudentAuth, studentAuthConfig } = await import('../lib/student-auth.ts')
  const proof = 'c'.repeat(64)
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
      assert.deepEqual(JSON.parse(init.body), { action: 'status', proof })
      return Response.json({ status: 'approved', name: 'PRIVATE' })
    })
    assert.deepEqual(await requestStudentAuth(studentAuthConfig(env), { action: 'status', proof }), { status: 'approved' })
    assert.equal(mockFetch.mock.callCount(), 1)
    mockFetch.mock.restore()
  }
  const config = studentAuthConfig(development)
  const mockFetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }, { status: 502 }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'unavailable' })
  mockFetch.mock.mockImplementation(async () => Response.json({ status: 'approved' }))
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'unavailable' })
  mockFetch.mock.mockImplementation(async () => { throw new Error('upstream detail') })
  assert.deepEqual(await requestStudentAuth(config, { action: 'session', session }), { status: 'unavailable' })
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

test('password change reads session from cookie and sends passwords only to Webpersama', async t => {
  setEnvironment(t)
  const fields = { currentPassword: 'prior test password', newPassword: 'new private test passphrase' }
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok' }))
  const response = await submit('ubah-sandi', { cookie: `katalis-session=${session}`, fields })
  assert.equal(service.mock.callCount(), 1)
  assert.deepEqual(JSON.parse(service.mock.calls[0].arguments[1].body), { action: 'change', session, ...fields })
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('Location'), '/akun?pesan=passwordChanged#hasil-akun')
  assert.equal(response.cookies.get('katalis-session').maxAge, 0)
  assert.equal(await response.text(), '')
})

test('password change requires cookie session and a distinct new password of 15–128 characters', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok' }))
  const currentPassword = 'current test password'
  const anonymous = await submit('ubah-sandi', { fields: { currentPassword, newPassword: 'new test password', session } })
  assert.equal(anonymous.headers.get('Location'), '/akun?pesan=sessionEnded#hasil-akun')
  for (const newPassword of ['x'.repeat(14), 'x'.repeat(129), currentPassword]) {
    const response = await submit('ubah-sandi', { cookie: `katalis-session=${session}`, fields: { currentPassword, newPassword } })
    assert.equal(response.headers.get('Location'), '/akun?pesan=changePassword#hasil-akun')
    assert.equal(response.headers.has('Set-Cookie'), false)
  }
  assert.equal(service.mock.callCount(), 0)
})

test('password change errors keep the cookie and expose only fixed messages', async t => {
  setEnvironment(t)
  const service = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'invalid' }))
  const fields = { currentPassword: 'previous test password', newPassword: 'new test password' }
  for (const [status, message] of [['invalid', 'changeInvalid'], ['password', 'changePassword'], ['limited', 'changeLimited'], ['unexpected response', 'unavailable']]) {
    service.mock.mockImplementation(async () => Response.json({ status, detail: fields.newPassword }))
    const response = await submit('ubah-sandi', { cookie: `katalis-session=${session}`, fields })
    assert.equal(response.headers.get('Location'), `/akun?pesan=${message}#hasil-akun`)
    assert.equal(response.headers.has('Set-Cookie'), false)
  }
})
