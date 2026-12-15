import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { NextRequest } from 'next/server.js'

registerHooks({ resolve(specifier, context, next) {
  if (specifier === 'next/server') return next('next/server.js', context)
  if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier)) return next(`${specifier}.ts`, context)
  return next(specifier, context)
} })

const site = 'https://katalis-persama.vercel.app'
const slug = 'olimpiade-sains-sekolah'
const session = 'b'.repeat(64)
const token = 'a'.repeat(64)
const deadline = '2027-03-01T16:30'
const packedSchedule = gzipSync(JSON.stringify({
  blocks: { source: 'Peta contoh', sheet: 'Gasal', year: '2026/2027', grades: [{ grade: 'X', groups: [{
    id: 'X-A1', grade: 'X', group: 'A1', periods: [{ start: '2026-10-05', end: '2026-10-09', label: 'Lab contoh', block: null }],
  }] }] },
  agenda: { source: 'Agenda contoh', blockVersion: 'Contoh', semesters: { gasal: { start: '2026-07-01', end: '2026-12-31' } },
    events: [], labLabels: ['Lab contoh'], missingBlockSchedule: { start: '2027-01-01', end: '2027-06-30' } },
})).toString('base64')

function live(t, overrides = {}) {
  for (const [key, value] of Object.entries({ NODE_ENV: 'production', VERCEL_ENV: 'production',
    KATALIS_STUDENT_LIVE: '1', KATALIS_STUDENT_TOKEN: token, KATALIS_LOCAL_STUDENT: undefined,
    KATALIS_LOCAL_APPLICATION: undefined, KATALIS_UI_CRYSTAL_DEMO: undefined, KATALIS_CATALOG_TOKEN: 'c'.repeat(64), KATALIS_PUBLISHED_SCHEDULE: packedSchedule, ...overrides })) {
    const before = process.env[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
    t.after(() => { if (before === undefined) delete process.env[key]; else process.env[key] = before })
  }
}

test('registration links are restricted to official contest slugs and deadlines are WITA', async () => {
  const { registrationPath, isApplicationDeadline, isUpcomingApplicationDeadline, formatApplicationDeadline } = await import('../lib/competition-registration.ts')
  assert.equal(registrationPath(slug), `/akun/daftar/${slug}`)
  for (const denied of ['//other.test', '../akun', 'oktan-itb-2027', 'uji-pengajuan-sekolah', 'tantangan-poster-sains', [slug]]) {
    assert.equal(registrationPath(denied), null)
  }
  assert.equal(isApplicationDeadline(deadline), true)
  for (const malformed of ['2027-02-29T12:00', '2027-03-01T24:00', `${deadline}Z`]) {
    assert.equal(isApplicationDeadline(malformed), false)
  }
  assert.match(formatApplicationDeadline(deadline), /1 Maret 2027.*16[.:]30 WITA/)
  assert.equal(isUpcomingApplicationDeadline(deadline, Date.parse('2027-03-01T08:29:59Z')), true)
  assert.equal(isUpcomingApplicationDeadline(deadline, Date.parse('2027-03-01T08:30:00Z')), false)
})

test('login resumes only the named competition after setting a private session', async t => {
  live(t)
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ok', session }))
  const { POST } = await import('../app/akun/tindakan/[action]/route.ts')
  const post = (daftar, tujuan = '') => POST(new NextRequest(`${site}/akun/tindakan/masuk`, {
    method: 'POST', headers: { Origin: site, 'x-vercel-forwarded-for': '192.0.2.2' },
    body: new URLSearchParams({ nis: '000001', password: '000001', daftar, tujuan }),
  }), { params: Promise.resolve({ action: 'masuk' }) })
  const response = await post(slug)
  assert.equal(response.headers.get('location'), `/akun/daftar/${slug}#hasil-pengajuan`)
  assert.match(response.headers.get('set-cookie'), /^__Host-katalis-session=/)
  assert.equal((await post('//other.test')).headers.get('location'), '/akun#hasil-akun')
  assert.equal((await post('', `/lomba/${slug}`)).headers.get('location'), `/lomba/${slug}`)
  assert.equal((await post('', 'https://example.test/daftar')).headers.get('location'), '/akun#hasil-akun')
})

test('registration POST requires a valid contest, same origin and session; rejected inputs are never forwarded', async t => {
  live(t)
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected upstream request') })
  const { POST } = await import('../app/akun/daftar/[slug]/kirim/route.ts')
  const post = ({ origin = site, cookie = session, name = 'Nama Contoh', group = 'X-A1', entry = slug } = {}) => POST(
    new NextRequest(`${site}/akun/daftar/${entry}/kirim`, {
      method: 'POST', headers: { Origin: origin, ...(cookie && { Cookie: `__Host-katalis-session=${cookie}` }) },
      body: new URLSearchParams({ nama: name, kelas: group }),
    }), { params: Promise.resolve({ slug: entry }) })
  assert.equal((await post({ entry: 'oktan-itb-2027' })).status, 404)
  assert.equal((await post({ origin: 'https://other.test' })).status, 403)
  assert.equal((await post({ cookie: '' })).headers.get('location'), `/akun?daftar=${slug}&pesan=sessionEnded#hasil-akun`)
  const badGroup = await post({ group: 'X-Z1' })
  assert.equal(badGroup.headers.get('location'), `/akun/daftar/${slug}?pesan=invalid-fields#hasil-pengajuan`)
  assert.equal(badGroup.headers.get('cache-control'), 'no-store')
  assert.equal(fetch.mock.callCount(), 0)
})

test('CRYSTAL submission uses only the installed fictional service or stays closed', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-09T00:00:00Z'))
  live(t, { KATALIS_UI_CRYSTAL_DEMO: '1', VERCEL: undefined })
  const network = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected network request') })
  const { POST } = await import('../app/akun/daftar/[slug]/kirim/route.ts')
  const { registrationRevision } = await import('../lib/competition-registration.ts')
  const slug = 'crystal-oktan-itb-2027'
  const origin = 'http://localhost:3315'
  const applicationDeadline = '2026-12-18T12:00'
  const attendanceStages = [{ name: 'Penyisihan', date: '2027-01-10' }, { name: 'Jika lolos: Final', date: '2027-01-31' }]
  const revisi = registrationRevision(session, slug, applicationDeadline, attendanceStages)
  const submit = (from = origin) => POST(new NextRequest(`${origin}/akun/daftar/${slug}/kirim`, {
    method: 'POST', headers: { Origin: from, Cookie: `katalis-session=${session}` },
    body: new URLSearchParams({ kelas: 'X-A1', revisi }),
  }), { params: Promise.resolve({ slug }) })

  assert.equal((await submit(site)).status, 404, 'demo flag cannot select the live service')

  delete process.env.VERCEL_ENV
  const entry = { slug, title: 'CRYSTAL — Simulasi lokal', category: 'Sains', summary: '', description: '', organizer: '', requirements: '',
    fee: null, sourceUrl: 'https://example.test/crystal-simulasi', registrationMode: 'sekolah', registrationUrl: null,
    registrationDeadline: '2027-01-03', applicationDeadline, attendanceStages }
  const request = t.mock.fn(async url => Response.json(url.endsWith(`/lomba/${slug}`) ? entry : { status: 'closed' }))
  globalThis.katalisCrystalFixture = { origin, request }
  t.after(() => { delete globalThis.katalisCrystalFixture })
  assert.equal((await submit(site)).status, 403)
  assert.equal((await submit()).headers.get('location'), `/akun/daftar/${slug}#hasil-pengajuan`)
  assert.deepEqual(request.mock.calls.map(call => call.arguments[0]), [
    `${origin}/api/katalis/v1/lomba/${slug}`, `${origin}/api/katalis/v1/pendaftaran`,
  ])
  const submitted = JSON.parse(request.mock.calls[1].arguments[1].body)
  assert.equal(submitted.action, 'submit')
  assert.equal(submitted.result.status, 'unknown')
  assert.deepEqual(submitted.result.dates.map(({ date }) => date), ['2027-01-10', '2027-01-31'])
  assert.equal(network.mock.callCount(), 0)
})

test('only server-calculated attendance reaches Webpersama, with no student data in redirect', async t => {
  live(t)
  const attendanceStages = [{ name: 'Penyisihan', date: '2026-10-07' }, { name: 'Final', date: null }]
  const entry = { slug, title: 'Contoh lokal', category: 'Sains', summary: '', description: '', organizer: '', requirements: '',
    fee: null, sourceUrl: 'https://example.test', registrationMode: 'sekolah', registrationUrl: null,
    registrationDeadline: '2027-03-02', applicationDeadline: deadline, attendanceStages }
  const fetch = t.mock.method(globalThis, 'fetch', async url => url.endsWith(`/lomba/${slug}`)
    ? Response.json(entry) : Response.json({ status: 'changed' }))
  const { POST } = await import('../app/akun/daftar/[slug]/kirim/route.ts')
  const { registrationRevision } = await import('../lib/competition-registration.ts')
  const revision = registrationRevision(session, slug, deadline, attendanceStages)
  const post = currentRevision => POST(new NextRequest(`${site}/akun/daftar/${slug}/kirim`, {
    method: 'POST', headers: { Origin: site, Cookie: `__Host-katalis-session=${session}` },
    body: new URLSearchParams({ nama: '  Nama Contoh  ', kelas: 'X-A1', revisi: currentRevision, status: 'clear', date: '2027-01-01' }),
  }), { params: Promise.resolve({ slug }) })
  for (const staleRevision of [
    registrationRevision(session, slug, deadline, attendanceStages.slice(0, 1)),
    registrationRevision('d'.repeat(64), slug, deadline, attendanceStages),
    registrationRevision(session, 'lomba-lain', deadline, attendanceStages),
  ]) {
    const stale = await post(staleRevision)
    assert.equal(stale.headers.get('location'), `/akun/daftar/${slug}?pesan=changed#hasil-pengajuan`)
    assert.equal(fetch.mock.callCount(), 1)
    fetch.mock.resetCalls()
  }
  const response = await post(revision)
  assert.equal(response.headers.get('location'), `/akun/daftar/${slug}?pesan=changed#hasil-pengajuan`)
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [
    `https://persama.my.id/api/katalis/v1/lomba/${slug}`, 'https://persama.my.id/api/katalis/v1/pendaftaran',
  ])
  const body = JSON.parse(fetch.mock.calls[1].arguments[1].body)
  assert.equal(Object.hasOwn(body, 'name'), false)
  assert.deepEqual({ action: body.action, group: body.group, slug: body.slug },
    { action: 'submit', group: 'X-A1', slug })
  assert.equal(body.result.status, 'conflict')
  assert.deepEqual(body.result.dates.map(({ date, status }) => ({ date, status })), [
    { date: '2026-10-07', status: 'conflict' }, { date: null, status: 'unknown' },
  ])
  assert.match(body.scheduleRevision, /^[a-f0-9]{64}$/)
})

test('application only opens with a valid official name from its private status response', async t => {
  live(t)
  const { registrationConfig, requestRegistration } = await import('../lib/competition-registration.ts')
  const request = { action: 'status', slug, session }
  let reply = { status: 'open', deadline, officialName: 'Siswa Contoh' }
  t.mock.method(globalThis, 'fetch', async () => Response.json(reply))
  assert.deepEqual(await requestRegistration(registrationConfig(), request), reply)
  reply = { status: 'open', deadline, officialName: 'Invalid\nname' }
  assert.deepEqual(await requestRegistration(registrationConfig(), request), { status: 'unavailable' })
  reply = { status: 'open', deadline }
  assert.deepEqual(await requestRegistration(registrationConfig(), request), { status: 'unavailable' })
  reply = { status: 'name-missing' }
  assert.deepEqual(await requestRegistration(registrationConfig(), request), reply)
})

test('receipts fail closed when upstream reply is malformed, and requests stay private', async t => {
  live(t)
  const { registrationConfig, requestRegistration } = await import('../lib/competition-registration.ts')
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'received', receipt: { group: 'X-A1' } }))
  const config = registrationConfig()
  assert.ok(config)
  assert.deepEqual(await requestRegistration(config, { action: 'status', slug, session }), { status: 'unavailable' })
  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, 'https://persama.my.id/api/katalis/v1/pendaftaran')
  assert.equal(init.cache, 'no-store')
  assert.deepEqual(JSON.parse(init.body), { action: 'status', slug, session })
})

test('the account list reads only the session, strips personal fields and rejects unknown decisions', async t => {
  live(t)
  const { registrationConfig, requestRegistrationList, requestRegistration } = await import('../lib/competition-registration.ts')
  const entry = { slug, title: 'Lomba Contoh', decision: 'approved', name: 'Tidak dikirim ke browser', id: 'internal' }
  let reply = { status: 'listed', entries: [entry] }
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(reply))
  const config = registrationConfig()
  assert.deepEqual(await requestRegistrationList(config, session), {
    status: 'listed', entries: [{ slug, title: 'Lomba Contoh', decision: 'approved' }],
  })
  assert.deepEqual(JSON.parse(fetch.mock.calls[0].arguments[1].body), { action: 'list', session })
  reply = { status: 'listed', entries: [{ ...entry, decision: 'other' }] }
  assert.deepEqual(await requestRegistrationList(config, session), { status: 'unavailable' })
  reply = { status: 'listed', entries: [{ ...entry, slug: 'uji-pengajuan-sekolah' }] }
  assert.deepEqual(await requestRegistrationList(config, session), { status: 'unavailable' })
  reply = { status: 'closed' }
  assert.deepEqual(await requestRegistrationList(config, session), { status: 'closed' })
  reply = { status: 'invalid-fields' }
  assert.deepEqual(await requestRegistrationList(config, session), { status: 'closed' })
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 404 }))
  assert.deepEqual(await requestRegistrationList(config, session), { status: 'closed' })
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }))
  assert.deepEqual(await requestRegistrationList(config, session), { status: 'unavailable' })
  const receipt = { group: 'X-A1', receivedAt: '2026-12-03T04:00:00Z', result: {
    status: 'unknown', dates: [{ name: 'Final', date: null, status: 'unknown', reason: 'Belum diumumkan' }],
  }, scheduleRevision: null }
  for (const decision of [undefined, 'pending', 'approved']) {
    reply = { status: 'received', receipt, ...(decision && { decision }) }
    assert.deepEqual(await requestRegistration(config, { action: 'status', slug, session }), reply)
  }
  reply = { status: 'received', receipt, decision: 'other' }
  assert.deepEqual(await requestRegistration(config, { action: 'status', slug, session }), { status: 'unavailable' })
})
