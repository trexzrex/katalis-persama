import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'

// Run only against the loopback servers backed by the isolated catalog test database.
const webpersama = 'http://127.0.0.1:3101'
const katalis = 'http://127.0.0.1:3100'
const collection = `${webpersama}/api/katalis-lomba`
const catalogApi = `${webpersama}/api/katalis/v1/lomba`
const password = process.env.KATALIS_FIXTURE_PASSWORD

function request(url, { method = 'GET', data, token } = {}) {
  return fetch(url, {
    method,
    headers: {
      ...(data && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `JWT ${token}` }),
    },
    body: data && JSON.stringify(data),
    signal: AbortSignal.timeout(60_000),
  })
}

test('only published versions reach KATALIS; dates and registration links are validated', { skip: !password, timeout: 150_000 }, async () => {
  const emptyCatalog = await request(catalogApi)
  assert.equal(emptyCatalog.status, 200, 'the local catalog API should be enabled')
  const credentials = { email: 'katalis-fixture@example.test', password }
  const loginUrl = `${webpersama}/api/users/login`
  let session = await request(loginUrl, { method: 'POST', data: credentials })
  if (!session.ok) {
    session = await request(`${webpersama}/api/users/first-register`, {
      method: 'POST', data: { ...credentials, nama: 'Admin Uji KATALIS', kelompok: 'inti' },
    })
  }
  assert.ok(session.ok, `fixture admin login returned ${session.status}`)
  const { token } = await session.json()
  const suffix = randomUUID().slice(0, 8)
  const slug = `uji-katalis-${suffix}`
  const detailApi = `${catalogApi}/${slug}`
  const detailPage = `${katalis}/lomba/${slug}`
  const title = `Simulasi KATALIS ${suffix}`
  const privateTitle = 'Judul revisi privat'
  const data = {
    slug, title, category: 'Literasi', summary: 'Ringkasan dari panel Webpersama.',
    description: 'Deskripsi latihan untuk uji integrasi.', organizer: 'Penyelenggara Uji',
    requirements: 'Terbuka bagi siswa.', fee: 'Gratis', sourceUrl: 'https://example.test/info',
    registrationMode: 'mandiri', registrationUrl: 'https://example.test/daftar',
    registrationDeadline: '2030-09-10',
    attendanceStages: [{ name: 'Presentasi', date: '2030-09-15' }, { name: 'Final' }],
  }

  const denied = await request(collection, { method: 'POST', data })
  assert.equal(denied.status, 403)
  for (const [scenario, invalid] of [
    ['tanggal tenggat tidak valid', { registrationDeadline: '2026-02-30' }],
    ['tanggal hadir tidak valid', { attendanceStages: [{ name: 'Final', date: '2027-02-29' }] }],
    ['jumlah tahap tanpa baris tahap', { attendanceStages: 1 }],
    ['daftar tahap kosong', { attendanceStages: [] }],
    ['tautan pendaftaran bukan HTTPS', { registrationUrl: 'http://example.test/daftar' }],
    ['tautan pendaftaran mandiri kosong', { registrationUrl: '' }],
  ]) {
    const response = await request(collection, { method: 'POST', token, data: { ...data, ...invalid, _status: 'published' } })
    if (response.ok) {
      const { doc: invalidDoc } = await response.json()
      await request(`${collection}/${invalidDoc.id}`, { method: 'DELETE', token })
    }
    assert.equal(response.status, 400, scenario)
  }

  const draft = await request(`${collection}?draft=true`, { method: 'POST', token, data: { ...data, _status: 'draft' } })
  assert.ok(draft.ok, `create draft returned ${draft.status}`)
  const { doc } = await draft.json()
  const record = `${collection}/${doc.id}`
  try {
    assert.equal((await request(detailApi)).status, 404)
    assert.equal((await request(detailPage)).status, 404)
    assert.equal((await request(`${record}?draft=true`)).status, 403)
    const draftCatalog = await request(catalogApi)
    assert.equal(draftCatalog.status, 200)
    assert.equal((await draftCatalog.json()).entries.some(entry => entry.slug === slug), false)

    const publish = await request(record, { method: 'PATCH', token, data: { ...data, _status: 'published' } })
    assert.ok(publish.ok, `publish returned ${publish.status}`)
    const detail = await request(detailApi)
    assert.equal(detail.status, 200)
    assert.match(detail.headers.get('Cache-Control'), /no-store/)
    const entry = await detail.json()
    assert.equal(entry.title, title)
    assert.equal(entry.registrationDeadline, '2030-09-10')
    assert.deepEqual(entry.attendanceStages, [{ name: 'Presentasi', date: '2030-09-15' }, { name: 'Final', date: null }])
    assert.equal(Object.hasOwn(entry, '_status'), false)

    const catalog = await (await request(`${katalis}/lomba`)).text()
    assert.ok(catalog.includes(title))
    assert.ok(catalog.includes('Tantangan Poster Sains'))
    const page = await (await request(detailPage)).text()
    assert.match(page, /Tanggal belum diumumkan/)
    assert.match(page, /Buka tautan simulasi/)

    const updateDraft = await request(`${record}?draft=true`, {
      method: 'PATCH', token, data: { title: privateTitle, _status: 'draft' },
    })
    assert.ok(updateDraft.ok, `save revised draft returned ${updateDraft.status}`)
    const revisedDetail = await request(detailApi)
    assert.equal(revisedDetail.status, 200)
    assert.equal((await revisedDetail.json()).title, title)
    const revisedCatalog = await request(catalogApi)
    assert.equal(revisedCatalog.status, 200)
    assert.equal((await revisedCatalog.json()).entries.find(entry => entry.slug === slug)?.title, title)
    const revisedPage = await request(detailPage)
    assert.equal(revisedPage.status, 200)
    const revisedHtml = await revisedPage.text()
    assert.ok(revisedHtml.includes(`<h1>${title}</h1>`))
    assert.ok(!revisedHtml.includes(privateTitle))

    const publishSchoolRoute = await request(record, {
      method: 'PATCH', token, data: { ...data, registrationMode: 'sekolah', _status: 'published' },
    })
    assert.ok(publishSchoolRoute.ok, `publish school route returned ${publishSchoolRoute.status}`)
    const schoolEntry = await request(detailApi)
    assert.equal(schoolEntry.status, 200)
    const { registrationMode, registrationUrl } = await schoolEntry.json()
    assert.equal(registrationMode, 'sekolah')
    assert.equal(registrationUrl, null)
    const schoolPage = await request(detailPage)
    assert.equal(schoolPage.status, 200)
    const schoolHtml = await schoolPage.text()
    assert.match(schoolHtml, /Status pendaftaran/)
    assert.match(schoolHtml, /Pengajuan belum dibuka/)
    const requirements = /<details(?![^>]*\sopen\b)[^>]*><summary>Syarat<\/summary>(.*?)<\/details>/s.exec(schoolHtml)
    assert.ok(requirements && schoolHtml.indexOf('Pengajuan belum dibuka') < requirements.index)
    assert.match(requirements[1], /Tenggat penyelenggara.*?Situs penyelenggara/s)
    assert.doesNotMatch(schoolHtml, /Buka pendaftaran resmi|Buka tautan simulasi|Ajukan lewat sekolah/)
    assert.doesNotMatch(schoolHtml, /https:\/\/example\.test\/daftar/)
    const schoolCatalog = await request(`${katalis}/lomba`)
    assert.equal(schoolCatalog.status, 200)
    const cards = (await schoolCatalog.text()).match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? []
    const schoolCard = cards.find(card => card.includes(`<h2>${title}</h2>`))
    assert.match(schoolCard ?? '', />Lewat sekolah<\/p>/)
    const exampleCard = cards.find(card => card.includes('<h2>Tantangan Poster Sains</h2>'))
    assert.match(exampleCard ?? '', />Jalur belum diumumkan<\/p>/)
  } finally {
    const cleanup = await request(record, { method: 'DELETE', token })
    assert.ok(cleanup.ok, `fixture cleanup returned ${cleanup.status}`)
  }
  assert.equal((await request(detailApi)).status, 404)
})
