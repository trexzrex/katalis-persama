import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'

const portal = 'http://127.0.0.1:3116'
const token = 'a'.repeat(64)
const session = 'b'.repeat(64)

test('student portal verifies the session before rendering every protected page', {
  skip: process.env.KATALIS_RUN_PORTAL_TEST !== '1', timeout: 90_000,
}, async t => {
  let sessionActive = true
  const backend = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    if (req.url !== '/api/katalis/v1/akun' || req.headers.authorization !== `Bearer ${token}`) {
      res.writeHead(404).end('{}')
      return
    }
    let body = ''
    for await (const chunk of req) body += chunk
    const input = JSON.parse(body)
    const result = input.action === 'login' && input.nis === '012345' && input.password === input.nis
      ? { status: 'ok', session }
      : { status: input.session === session && sessionActive ? 'ok' : 'invalid' }
    if (input.action === 'logout' && input.session === session) sessionActive = false
    res.end(JSON.stringify(result))
  })
  await new Promise((resolve, reject) => backend.once('error', reject).listen(3117, '127.0.0.1', resolve))
  t.after(() => { backend.closeAllConnections(); backend.close() })

  const env = Object.fromEntries(['SystemRoot', 'PATH', 'TEMP', 'TMP'].flatMap(key =>
    process.env[key] ? [[key, process.env[key]]] : []))
  const next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', '3116'], {
    env: { ...env, NODE_ENV: 'development', NEXT_TELEMETRY_DISABLED: '1', KATALIS_LOCAL_STUDENT: '1', KATALIS_STUDENT_TOKEN: token },
  })
  t.after(() => { next.kill() })
  next.stderr.resume()
  next.stdout.setEncoding('utf8')
  const ready = new Promise((resolve, reject) => {
    next.stdout.on('data', chunk => { if (chunk.includes('Ready')) resolve() })
    once(next, 'exit').then(([code]) => reject(new Error(`Local Next.js exited: ${code}`)), reject)
  })
  await Promise.race([ready, delay(25_000, null, { ref: false }).then(() => { throw new Error('Local Next.js did not start') })])

  const protectedPaths = ['/', '/lomba', '/lomba/tantangan-poster-sains', '/kalender']
  async function get(path, headers) {
    return fetch(`${portal}${path}`, { headers, redirect: 'manual', signal: AbortSignal.timeout(20_000) })
  }
  const request = (action, fields, cookie) => fetch(`${portal}/akun/tindakan/${action}`, {
    method: 'POST', headers: { Origin: portal, ...(cookie && { Cookie: cookie }) },
    body: new URLSearchParams(fields), redirect: 'manual', signal: AbortSignal.timeout(20_000),
  })

  for (const path of protectedPaths) {
    const response = await get(path)
    assert.equal(response.status, 307, path)
    assert.equal(new URL(response.headers.get('location'), portal).pathname, '/akun')
    assert.match(response.headers.get('cache-control'), /no-store/)
    assert.doesNotMatch(await response.text(), /Tantangan Poster Sains|Temukan lomba\.|Peta blok per kelas/)
  }
  const loginScreen = await get('/akun?tujuan=%2Flomba%2Ftantangan-poster-sains')
  assert.equal(loginScreen.status, 200)
  assert.match(await loginScreen.text(), /name="tujuan" value="\/lomba\/tantangan-poster-sains"/)

  const login = await request('masuk', { nis: '012345', password: '012345', tujuan: '/lomba/tantangan-poster-sains' })
  assert.equal(login.status, 303)
  assert.equal(login.headers.get('location'), '/lomba/tantangan-poster-sains')
  assert.match(login.headers.get('set-cookie'), /;\s*Path=\/;/i)
  const cookie = login.headers.get('set-cookie').split(';', 1)[0]

  for (const path of protectedPaths) {
    const response = await get(path, { Cookie: cookie })
    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('cache-control'), /no-store/)
  }
  const rsc = await get('/lomba/tantangan-poster-sains?_rsc=portal-test', { RSC: '1' })
  assert.doesNotMatch(await rsc.text(), /Tantangan Poster Sains/)
  assert.match(rsc.headers.get('cache-control'), /no-store/)

  const logout = await request('keluar', {}, cookie)
  assert.equal(logout.status, 303)
  assert.equal((await get('/kalender', { Cookie: cookie })).status, 307)
})
