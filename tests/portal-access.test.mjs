import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { gzipSync } from 'node:zlib'

// Exercise the candidate build with only in-process replies to the baseline
// Webpersama contract. Never let this process connect to Webpersama.
function mockWebpersama() {
  const token = 'a'.repeat(64)
  const session = 'b'.repeat(64)
  let sessionActive = false
  let named = false
  let phone
  let receipt
  const api = 'https://persama.my.id/api/katalis/v1/'
  const slug = 'lomba-uji-kontrak'
  const deadline = '2099-01-05T12:00'
  const date = '2099-01-09'
  const competition = {
    slug, title: 'Lomba Uji Kontrak', category: 'Sains', summary: 'Ringkasan uji', description: 'Deskripsi uji',
    organizer: 'Panitia uji', requirements: 'Syarat uji', fee: null, sourceUrl: 'https://example.test',
    registrationMode: 'sekolah', registrationUrl: null, registrationDeadline: date, applicationDeadline: deadline,
    attendanceStages: [{ name: 'Presentasi', date }, { name: 'Final', date: null }],
  }
  const independent = { ...competition, slug: 'mandiri-uji-kontrak', title: 'Lomba Mandiri Uji', registrationMode: 'mandiri',
    registrationUrl: 'https://example.test/daftar', applicationDeadline: null }
  const closedIntake = { ...competition, slug: 'intake-tutup-uji', title: 'Lomba Intake Tutup' }
  globalThis.fetch = async (url, options) => {
    const path = String(url)
    const authorization = new Headers(options?.headers).get('authorization')
    if (authorization === `Bearer ${'c'.repeat(64)}`) {
      if (path === `${api}lomba/${slug}`) return Response.json(competition)
      if (path === `${api}lomba/${independent.slug}`) return Response.json(independent)
      if (path === `${api}lomba/${closedIntake.slug}`) return Response.json(closedIntake)
      if (path === `${api}lomba`) return Response.json({ entries: [competition, independent, closedIntake] })
    }
    if (authorization !== `Bearer ${token}`) return new Response(null, { status: 404 })
    const input = JSON.parse(options?.body ?? '{}')
    if (path === `${api}akun`) {
      if (input.action === 'login' && ['012345', '054321'].includes(input.nis) && input.password === input.nis) {
        sessionActive = true
        named = input.nis === '054321'
        return Response.json({ status: 'ok', session })
      }
      if (input.session === session && sessionActive && ['session', 'logout'].includes(input.action)) {
        if (input.action === 'logout') sessionActive = false
        return Response.json({
          status: 'ok',
          ...(named && { officialName: 'Siswa Bernama' }),
          ...(phone && { phone }),
        })
      }
      if (input.action === 'password' && input.session === session && sessionActive) {
        return Response.json(input.current === '012345' && input.next === 'SandiBaru123'
          ? { status: 'ok' } : { status: 'wrong-password' })
      }
      if (input.action === 'remove-phone' && input.confirmed === true && input.session === session && sessionActive) {
        phone = undefined
        return Response.json({ status: 'ok' })
      }
      if (input.action === 'phone' && input.session === session && sessionActive) {
        phone = input.value
        return Response.json({ status: 'ok' })
      }
      return Response.json({ status: 'invalid' })
    }
    if (path === `${api}aspirasi` && input.session === session && sessionActive &&
        input.identity === 'anonymous' && input.message === 'Saran uji') {
      return Response.json({ status: 'received' })
    }
    if (path === `${api}pendaftaran` && input.session === session && sessionActive) {
      if (input.action === 'list') return Response.json({ status: 'listed', entries: receipt ? [{ slug, title: competition.title, decision: 'pending' }] : [] })
      if (input.slug === slug) {
        if (input.action === 'submit' && input.group === 'X-A1' && input.result?.status === 'conflict' && !receipt) {
          receipt = { group: input.group, result: input.result, scheduleRevision: input.scheduleRevision, receivedAt: '2099-01-03T04:00:00Z' }
        } else if (input.action !== 'status') return Response.json({ status: 'invalid-fields' })
        return Response.json(receipt ? { status: 'received', receipt } : { status: 'open', deadline, officialName: 'Siswa Uji' })
      }
      if (receipt && input.action === 'status') {
        // Unsupported replies must not become a receipt or a school decision in the UI.
        if (input.slug === 'keputusan-di-luar-kontrak') return Response.json({ status: 'received', receipt, decision: 'rejected' })
        if (input.slug === 'bukti-tanpa-tanggal') return Response.json({ status: 'received', receipt: { ...receipt, receivedAt: undefined } })
      }
      return Response.json({ status: 'closed' })
    }
    return new Response(null, { status: 404 })
  }
}

const packedSchedule = gzipSync(JSON.stringify({
  blocks: { source: 'Peta contoh', sheet: 'Gasal', year: '2098/2099', grades: [{ grade: 'X', groups: [{
    id: 'X-A1', grade: 'X', group: 'A1', periods: [{ start: '2099-01-05', end: '2099-01-16', label: 'Lab contoh', block: null }],
  }] }] },
  agenda: { source: 'Dokumen agenda uji', blockVersion: 'Contoh', events: [
    { start: '2099-01-11', end: '2099-01-12', label: 'Libur semester uji' },
    { start: '2098-12-30', end: '2099-01-02', label: 'Agenda lintas bulan uji' },
    { start: '2098-12-05', end: '2098-12-05', label: 'Agenda umum uji' },
    { start: '2099-01-08', end: '2099-01-08', label: 'Agenda tingkat XI uji', grades: ['XI'] },
  ], labLabels: ['Lab contoh'],
    semesters: { gasal: { start: '2098-08-01', end: '2099-01-16' }, genap: { start: '2099-01-17', end: '2099-06-30' } },
    missingBlockSchedule: { start: '2099-01-17', end: '2099-06-30' } },
})).toString('base64')

const portalTest = { skip: process.env.KATALIS_RUN_PORTAL_TEST !== '1', timeout: 90_000 }

async function startPortal(t, schedule = packedSchedule) {
  const env = Object.fromEntries(['SystemRoot', 'PATH', 'TEMP', 'TMP'].flatMap(key =>
    process.env[key] ? [[key, process.env[key]]] : []))
  const preload = `data:text/javascript,${encodeURIComponent(`(${mockWebpersama.toString()})()`)}`
  const next = spawn(process.execPath, ['--import', preload, 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '0'], {
    env: { ...env, NODE_ENV: 'production', VERCEL_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
      KATALIS_STUDENT_LIVE: '1', KATALIS_STUDENT_TOKEN: 'a'.repeat(64), KATALIS_CATALOG_TOKEN: 'c'.repeat(64),
      KATALIS_PUBLISHED_SCHEDULE: schedule },
  })
  t.after(() => { next.kill() })
  let stderr = ''
  next.stderr.on('data', chunk => { stderr += chunk })
  next.stdout.setEncoding('utf8')
  const ready = new Promise((resolve, reject) => {
    let stdout = ''
    next.stdout.on('data', chunk => {
      stdout += chunk
      const address = /http:\/\/127\.0\.0\.1:\d+/.exec(stdout)?.[0]
      if (address && stdout.includes('Ready')) resolve(address)
    })
    once(next, 'exit').then(([code]) => reject(new Error(`Candidate Next.js exited: ${code}\n${stderr}`)), reject)
  })
  const portal = await Promise.race([ready, delay(25_000, null, { ref: false }).then(() => { throw new Error('Candidate build did not start') })])
  const origin = 'https://katalis-persama.vercel.app'
  const request = async (path, options) => {
    try {
      return await fetch(`${portal}${path}`, { ...options, headers: { Connection: 'close', ...options.headers },
        redirect: 'manual', signal: AbortSignal.timeout(20_000) })
    } catch (cause) {
      throw new Error(`${options.method ?? 'GET'} ${path} failed\n${stderr}`, { cause })
    }
  }
  const get = (path, headers) => request(path, { headers })
  const post = (path, fields, cookie) => request(path, {
    method: 'POST', headers: { Origin: origin, 'x-vercel-forwarded-for': '127.0.0.1', ...(cookie && { Cookie: cookie }) },
    body: new URLSearchParams(fields),
  })
  return { get, post, portal }
}

test('browser login replaces the signed-out account page', {
  ...portalTest, skip: process.env.KATALIS_RUN_BROWSER_TEST !== '1',
}, async t => {
  const { portal } = await startPortal(t)
  const browser = spawn('python', ['tests/account-browser.py', portal], { stdio: 'inherit' })
  t.after(() => browser.kill())
  assert.equal((await once(browser, 'exit'))[0], 0)
})

test('FigCraft build preserves verified access and changes only the password', portalTest, async t => {
  const { get, post, portal } = await startPortal(t)
  const detail = '/lomba/lomba-uji-kontrak'
  const independentDetail = '/lomba/mandiri-uji-kontrak'
  const receipt = '/akun/daftar/lomba-uji-kontrak'
  const phone = '/akun/kelola/telepon'
  const password = '/akun/kelola/sandi'
  const protectedPaths = ['/lomba', detail, independentDetail, '/kalender', '/aspirasi', receipt, phone, password]
  const publicHome = await get('/')
  assert.equal(publicHome.status, 200)
  assert.match(publicHome.headers.get('cache-control'), /no-store/)
  const publicHtml = await publicHome.text()
  assert.match(publicHtml, /Temukan lomba\./)
  assert.match(publicHtml, /Suarakan idemu\./)
  assert.match(publicHtml, /id="cara-kerja"/)
  assert.doesNotMatch(publicHtml, /Navigasi utama|Cari lomba\.|href="\/(?:lomba|kalender|aspirasi)"|<strong>Buka Akun<\/strong>/)

  for (const path of protectedPaths) {
    const response = await get(path)
    assert.equal(response.status, 307, path)
    assert.equal(new URL(response.headers.get('location'), portal).pathname, '/akun')
    assert.match(response.headers.get('cache-control'), /no-store/)
    assert.doesNotMatch(await response.text(), /Lomba Uji Kontrak|Lomba Mandiri Uji|Kalender Kelas|Pengajuan tercatat|Tambah nomor telepon|Ganti kata sandi/)
  }
  const loginScreen = await get(`/akun?tujuan=${encodeURIComponent(detail)}`)
  assert.equal(loginScreen.status, 200)
  const loginHtml = await loginScreen.text()
  assert.match(loginHtml, /href="\/"[^>]*>[^]*?Kembali ke Beranda<\/a>/)
  assert.match(loginHtml, /name="tujuan" value="\/lomba\/lomba-uji-kontrak"/)
  assert.doesNotMatch(loginHtml, /Isi kedua kolom dengan NIS yang sama|aria-describedby="panduan-masuk"/)

  const invalidLogin = await post('/akun/tindakan/masuk', { nis: '12345', password: '12345', tujuan: detail })
  assert.equal(invalidLogin.status, 303)
  assert.equal(invalidLogin.headers.get('set-cookie'), null)
  const loginError = await get(invalidLogin.headers.get('location'))
  assert.match(await loginError.text(), /Periksa NIS yang terdaftar/)

  const login = await post('/akun/tindakan/masuk', { nis: '012345', password: '012345', tujuan: detail })
  assert.equal(login.status, 303)
  assert.equal(login.headers.get('location'), detail)
  assert.match(login.headers.get('set-cookie'), /;\s*Path=\/;/i)
  const cookie = login.headers.get('set-cookie').split(';', 1)[0]

  const studentHome = await get('/', { Cookie: cookie })
  assert.equal(studentHome.status, 200)
  assert.match(studentHome.headers.get('cache-control'), /no-store/)
  const studentHtml = await studentHome.text()
  assert.match(studentHtml, /Cek jadwal kelas\./)
  assert.doesNotMatch(studentHtml, /Langkah awal menuju prestasi\./)
  for (const [href, label] of [['/', 'Beranda'], ['/lomba', 'Lomba'], ['/kalender', 'Kalender'], ['/aspirasi', 'Aspirasi'], ['/akun', 'Akun']]) {
    assert.match(studentHtml, new RegExp(`href="${href}"[^>]*>[^<]*<svg[^]*?</svg>${label}</a>`))
  }

  const headers = { Cookie: cookie }
  const aspirasi = await get('/aspirasi', headers)
  assert.equal(aspirasi.status, 200)
  const aspirasiHtml = await aspirasi.text()
  assert.match(aspirasiHtml, /Kirim Aspirasi/)
  assert.match(aspirasiHtml, /Nama dari akun belum tersedia\./)
  assert.match(aspirasiHtml, /Tanpa nama/)
  assert.match(aspirasiHtml, /Petugas sekolah yang ditunjuk dapat membaca pesan ini\./)
  assert.match(aspirasiHtml, /action="\/akun\/tindakan\/aspirasi"/)
  assert.equal((await get('/aspirasi?pesan=gagal', headers)).status, 200)

  // A roster name in the same session reply makes "Dengan nama" available.
  const namedLogin = await post('/akun/tindakan/masuk', { nis: '054321', password: '054321', tujuan: '/aspirasi' })
  assert.equal(namedLogin.status, 303)
  assert.equal(namedLogin.headers.get('location'), '/aspirasi')
  const namedCookie = namedLogin.headers.get('set-cookie').split(';', 1)[0]
  const namedHtml = await (await get('/aspirasi', { Cookie: namedCookie })).text()
  assert.doesNotMatch(namedHtml, /Nama dari akun belum tersedia\./)
  assert.match(namedHtml, /Dengan nama/)

  const schoolHtml = await (await get(`${detail}?kelas=X-A1`, headers)).text()
  assert.match(schoolHtml, /href="\/akun\/daftar\/lomba-uji-kontrak\?kelas=X-A1">Ajukan lewat sekolah<\/a>/)
  assert.match(schoolHtml, /Persetujuan sekolah belum berarti terdaftar di panitia/)
  assert.match(schoolHtml, /Timeline Lomba/)
  const requirements = /<details(?![^>]*\sopen\b)[^>]*><summary>Syarat<\/summary>(.*?)<\/details>/s.exec(schoolHtml)?.[1]
  assert.ok(requirements, 'Syarat starts closed')
  for (const info of ['Ringkasan uji', 'Deskripsi uji', 'Panitia uji', 'Tenggat penyelenggara', 'Situs penyelenggara']) {
    assert.ok(requirements.includes(info), `${info} remains available inside Syarat`)
  }
  assert.doesNotMatch(schoolHtml, /Cek bentrok jadwal|<select\b/)
  const closedIntakeHtml = await (await get('/lomba/intake-tutup-uji?kelas=X-A1', headers)).text()
  assert.match(closedIntakeHtml, /Sekolah tidak sedang menerima pengajuan/)
  assert.doesNotMatch(closedIntakeHtml, /Pengajuan belum dibuka/)
  assert.doesNotMatch(closedIntakeHtml, /href="\/akun\/daftar\/intake-tutup-uji|Sekolah mendaftarkanmu/)
  const catalogHtml = await (await get('/lomba', headers)).text()
  assert.match(catalogHtml, /Cek status pengajuan/)
  assert.doesNotMatch(catalogHtml, /Pendaftaran dibuka/)
  const independentHtml = await (await get(`${independentDetail}?kelas=X-A1`, headers)).text()
  assert.match(independentHtml, /Pengajuan lewat sekolah/)
  assert.doesNotMatch(independentHtml + catalogHtml, /https:\/\/example\.test\/daftar|Buka pendaftaran resmi|Daftar mandiri|Jalur mandiri/)
  assert.doesNotMatch(independentHtml, /\/akun\/daftar\/mandiri-uji-kontrak/)
  const closedForm = await get('/akun/daftar/mandiri-uji-kontrak', headers)
  assert.equal(closedForm.status, 307)
  assert.equal(closedForm.headers.get('location'), independentDetail)

  const unchecked = await (await get(receipt, headers)).text()
  assert.match(unchecked, /Siswa Uji/)
  assert.doesNotMatch(unchecked, /name="revisi"/)
  const checked = await (await get(`${receipt}?kelas=X-A1`, headers)).text()
  assert.match(checked, /Bentrok — blok lab/)
  assert.match(checked, /Cek bentrok jadwal/)
  assert.match(checked.replaceAll('<!-- -->', ''), /Final belum bisa dicek/)
  const revision = /name="revisi" value="([a-f0-9]{64})"/.exec(checked)?.[1]
  assert.ok(revision, 'checked form should supply a baseline revision')
  const submit = await post(`${receipt}/kirim`, { kelas: 'X-A1', revisi: revision }, cookie)
  assert.equal(submit.status, 303)
  assert.equal(submit.headers.get('location'), `${receipt}#hasil-pengajuan`)

  const account = await get('/akun', headers)
  const accountHtml = await account.text()
  assert.match(accountHtml, /href="\/akun\/kelola\/telepon"[^>]*>[^]*?Tambah nomor telepon/)
  assert.match(accountHtml, /href="\/akun\/kelola\/sandi"[^>]*>[^]*?Ganti kata sandi/)
  assert.match(accountHtml, /Lomba Uji Kontrak/)
  assert.match(accountHtml, /Menunggu keputusan sekolah/)
  assert.doesNotMatch(accountHtml, /Siswa Uji|Nama belum|Tanggal pengajuan belum|2099-01-03|Bantuan ganti kata sandi/)
  const phoneResponse = await get(phone, headers)
  assert.equal(phoneResponse.status, 200)
  const phoneHtml = await phoneResponse.text()
  assert.match(phoneHtml, /Admin sekolah dapat mengunduh nama dan nomor lengkapmu/)
  assert.match(phoneHtml, /href="\/akun#akses-akun"/)
  assert.match(phoneHtml, /aria-current="location"[^>]*href="\/akun"|href="\/akun"[^>]*aria-current="location"/)
  const phoneFields = phoneHtml.match(/<input\b[^>]*type="tel"[^>]*>/g) ?? []
  assert.equal(phoneFields.length, 1)
  assert.match(phoneFields[0], /\bname="nomor"/)
  assert.doesNotMatch(phoneFields[0], /\bdisabled=""/)
  assert.match(phoneHtml, /<form[^>]*action="\/akun\/tindakan\/telepon"[^>]*method="post"/)
  assert.match(phoneHtml, /<button[^>]*type="submit"[^>]*>Simpan nomor<\/button>/)

  const savedPhone = await post('/akun/tindakan/telepon', { nomor: '0812 3456 7890' }, cookie)
  assert.equal(savedPhone.status, 303)
  assert.equal(savedPhone.headers.get('location'), '/akun?pesan=teleponTersimpan#hasil-akun')
  const accountWithPhone = await (await get('/akun', headers)).text()
  assert.match(accountWithPhone, /Nomor telepon/)
  assert.match(accountWithPhone, /•••• 7890/)
  const rejectedPhone = await post('/akun/tindakan/telepon', { nomor: '123' }, cookie)
  assert.equal(rejectedPhone.status, 303)
  assert.equal(rejectedPhone.headers.get('location'), '/akun/kelola/telepon?pesan=teleponTidakBerlaku')
  assert.doesNotMatch(phoneHtml, /Hapus nomor/)
  assert.match(await (await get(phone, headers)).text(), /Hapus nomor/)
  const removal = '/akun/tindakan/hapus-telepon'
  assert.equal((await post(removal, {}, cookie)).headers.get('location'), '/akun/kelola/telepon?pesan=konfirmasiHapus')
  assert.match(await (await get(phone, headers)).text(), /Hapus nomor/)
  assert.equal((await post(removal, { konfirmasi: 'hapus' }, cookie)).headers.get('location'), '/akun?pesan=teleponDihapus#hasil-akun')
  assert.doesNotMatch(await (await get(phone, headers)).text(), /Hapus nomor|value="0812 3456 7890"/)

  const aspirationSent = await post('/akun/tindakan/aspirasi', { identitas: 'tanpa-nama', pesan: 'Saran uji' }, cookie)
  assert.equal(aspirationSent.status, 303)
  assert.equal(aspirationSent.headers.get('location'), '/aspirasi?pesan=terkirim')
  assert.match(await (await get('/aspirasi?pesan=terkirim', headers)).text(), /Aspirasi terkirim/)
  const aspirationIncomplete = await post('/akun/tindakan/aspirasi', { pesan: 'Saran uji' }, cookie)
  assert.equal(aspirationIncomplete.status, 303)
  assert.equal(aspirationIncomplete.headers.get('location'), '/aspirasi?pesan=identitas')

  const passwordResponse = await get(password, headers)
  assert.equal(passwordResponse.status, 200)
  const passwordHtml = await passwordResponse.text()
  assert.match(passwordHtml, /Sandi baru minimal 8 karakter\./)
  assert.match(passwordHtml, /Lupa kata sandi\? Hubungi petugas sekolah\./)
  assert.doesNotMatch(passwordHtml, /Penyimpanan belum tersedia\./)
  assert.match(passwordHtml, /href="\/akun#akses-akun"/)
  assert.match(passwordHtml, /action="\/akun\/tindakan\/sandi"/)
  const passwordFields = passwordHtml.match(/<input\b[^>]*type="password"[^>]*>/g) ?? []
  assert.equal(passwordFields.length, 3)
  for (const field of passwordFields) {
    assert.doesNotMatch(field, /\bdisabled=""/)
    assert.match(field, /\bname="(?:current|next|confirm)"/)
  }
  assert.match(passwordHtml, /<button[^>]*>Simpan kata sandi<\/button>/)

  const short = await post('/akun/tindakan/sandi', { current: '012345', next: '1234567', confirm: '1234567' }, cookie)
  assert.equal(short.headers.get('location'), '/akun/kelola/sandi?pesan=sandiPendek')
  const mismatch = await post('/akun/tindakan/sandi', { current: '012345', next: 'SandiBaru123', confirm: 'SandiBaru124' }, cookie)
  assert.equal(mismatch.headers.get('location'), '/akun/kelola/sandi?pesan=sandiBeda')
  const wrongCurrent = await post('/akun/tindakan/sandi', { current: 'salah', next: 'SandiBaru123', confirm: 'SandiBaru123' }, cookie)
  assert.equal(wrongCurrent.headers.get('location'), '/akun/kelola/sandi?pesan=sandiLama')
  const changed = await post('/akun/tindakan/sandi', { current: '012345', next: 'SandiBaru123', confirm: 'SandiBaru123' }, cookie)
  assert.equal(changed.status, 303)
  assert.equal(changed.headers.get('location'), '/akun?pesan=sandiBerubah#hasil-akun')
  const afterChange = await get('/akun?pesan=sandiBerubah', headers)
  assert.equal(afterChange.status, 200)
  assert.match(await afterChange.text(), /Kata sandi diperbarui\./)
  assert.equal((await get('/akun/kelola/lain', headers)).status, 404)

  for (const path of protectedPaths) {
    const response = await get(path, { Cookie: cookie })
    assert.equal(response.status, 200, path)
    assert.match(response.headers.get('cache-control'), /no-store/)
  }
  const receiptHtml = await (await get(receipt, { Cookie: cookie })).text()
  assert.match(receiptHtml, /Pengajuan tercatat di KATALIS/)
  assert.match(receiptHtml, /2099-01-03T04:00:00Z/)
  assert.match(receiptHtml, /Keputusan sekolah belum tersedia/)
  assert.doesNotMatch(receiptHtml, /Menunggu keputusan sekolah|Disetujui sekolah|Ditolak sekolah/)
  for (const slug of ['keputusan-di-luar-kontrak', 'bukti-tanpa-tanggal']) {
    const malformed = await get(`/akun/daftar/${slug}`, headers)
    assert.equal(malformed.status, 200, slug)
    const html = await malformed.text()
    assert.match(html, /Pengajuan belum bisa dimuat/)
    assert.doesNotMatch(html, /Pengajuan tercatat di KATALIS|Ditolak sekolah|name="revisi"/)
  }

  const rsc = await get(`${detail}?_rsc=portal-test`, { RSC: '1' })
  assert.doesNotMatch(await rsc.text(), /Lomba Uji Kontrak/)
  assert.match(rsc.headers.get('cache-control'), /no-store/)

  const logout = await post('/akun/tindakan/keluar', {}, cookie)
  assert.equal(logout.status, 303)
  assert.equal((await get('/kalender', { Cookie: cookie })).status, 307)
  for (const path of [phone, password]) {
    const expired = await get(path, headers)
    assert.equal(expired.status, 307)
    assert.equal(expired.headers.get('location'), '/akun?pesan=sessionEnded#hasil-akun')
  }
})

test('School detail with verified open intake does not offer Daftar when the form has no class groups', portalTest, async t => {
  const { get, post } = await startPortal(t, '')
  const login = await post('/akun/tindakan/masuk', { nis: '012345', password: '012345' })
  assert.equal(login.status, 303)
  const headers = { Cookie: login.headers.get('set-cookie').split(';', 1)[0] }
  const form = await get('/akun/daftar/lomba-uji-kontrak', headers)
  assert.equal(form.status, 200)
  assert.match(await form.text(), /Pengajuan belum bisa dimuat/)
  const detail = await get('/lomba/lomba-uji-kontrak', headers)
  assert.equal(detail.status, 200)
  const html = await detail.text()
  assert.doesNotMatch(html, /href="\/akun\/daftar\/lomba-uji-kontrak(?:[?"#])/)
  assert.match(html, /Kelompok kelas belum tersedia/)
})

test('Kalender groups filtered school agenda by start month without exposing the source label', portalTest, async t => {
  const { get, post } = await startPortal(t)
  const login = await post('/akun/tindakan/masuk', { nis: '012345', password: '012345' })
  assert.equal(login.status, 303)
  const headers = { Cookie: login.headers.get('set-cookie').split(';', 1)[0] }
  const readAgenda = async query => {
    const response = await get(`/kalender?${query}`, headers)
    assert.equal(response.status, 200)
    const html = (await response.text()).replaceAll('<!-- -->', '')
    const section = html.slice(0, html.indexOf('</main>')).split('<section').at(-1)
    return { html, section }
  }

  const { html, section } = await readAgenda('kelas=X-A1')
  assert.match(html, /href="#agenda-sekolah">Ke agenda sekolah/)
  assert.match(section, /<details[^>]*><summary[^>]*id="agenda-sekolah"/)
  assert.equal((section.match(/<details\b/g) ?? []).length, 3)
  assert.doesNotMatch(section, /<details[^>]*\bopen\b|Sumber:|Dokumen agenda uji|Agenda tingkat XI uji/)
  assert.match(section, /Menampilkan agenda umum dan agenda untuk X A1\./)
  const monthList = section.slice(section.indexOf('</summary>') + '</summary>'.length)
  const months = Array.from(monthList.matchAll(/<details[^>]*><summary[^>]*>([^]*?)<\/summary>([^]*?)<\/details>/g))
  assert.equal(months.length, 2)
  assert.match(months[0][1], /Desember 2098/)
  assert.match(months[0][2], /Agenda umum uji[^]*datetime="2098-12-30"[^]*datetime="2099-01-02"[^]*Agenda lintas bulan uji/i)
  assert.match(months[1][1], /Januari 2099/)
  assert.match(months[1][2], /Libur semester uji[^]*Kedua sumber berbeda/)
  assert.doesNotMatch(months[1][2], /Agenda lintas bulan uji/)

  const allGroups = await readAgenda('semester=gasal')
  assert.match(allGroups.section, /Menampilkan agenda umum dan agenda semua tingkat\./)
  assert.match(allGroups.section, /Agenda tingkat XI uji/)

  const empty = await readAgenda('semester=genap&kelas=X-A1')
  assert.match(empty.html, /Genap \(contoh\)/)
  assert.match(empty.section, /Agenda Genap belum tersedia di KATALIS\./)
  assert.doesNotMatch(empty.section, /<details\b|Agenda lintas bulan uji/)
})

test('Kalender renders one class schedule for the displayed month and keeps the date and agenda links', portalTest, async t => {
  const { get, post } = await startPortal(t)
  const login = await post('/akun/tindakan/masuk', { nis: '012345', password: '012345' })
  assert.equal(login.status, 303)
  const headers = { Cookie: login.headers.get('set-cookie').split(';', 1)[0] }
  const readCalendar = async query => {
    const response = await get(`/kalender?${query}`, headers)
    assert.equal(response.status, 200)
    return (await response.text()).split('</main>')[0].replaceAll('<!-- -->', '')
  }

  const january = await readCalendar('kelas=X-A1&bulan=2099-01')
  assert.match(january, /href="#daftar-tanggal"[^>]*>[^]*?Ke jadwal kelas bulan ini<\/a>/)
  const monthlySchedule = /<summary id="daftar-tanggal"[^>]*>([^]*?)<\/details>/.exec(january)?.[1]
  assert.ok(monthlySchedule, 'monthly class schedule')
  assert.match(monthlySchedule, /Jadwal kelas bulan ini[^]*?Januari 2099<\/small>/)
  assert.doesNotMatch(january, /<h3[^>]*>Daftar (?:contoh )?blok<\/h3>|Daftar blok dan agenda/)
  assert.match(monthlySchedule, /href="\/kalender\?kelas=X-A1&amp;semester=gasal&amp;tanggal=2099-01-11#rincian-tanggal"[^]*?Kedua sumber berbeda/)
  assert.equal((monthlySchedule.match(/Kedua sumber berbeda/g) ?? []).length, 1, 'adjacent dates with the same warning share one row')
  assert.doesNotMatch(monthlySchedule, /Agenda lintas bulan uji|Libur semester uji/)
  assert.match(january, /Sumber peta blok: Peta contoh/)
  assert.match(january, /Ke agenda sekolah/)

  const selected = await readCalendar('kelas=X-A1&tanggal=2099-01-12')
  const selectedSchedule = /<summary id="daftar-tanggal"[^>]*>([^]*?)<\/details>/.exec(selected)?.[1]
  assert.ok(selectedSchedule, 'monthly class schedule with a selected date')
  assert.match(selectedSchedule, /tanggal=2099-01-12#rincian-tanggal" aria-current="true"/)

  const december = await readCalendar('kelas=X-A1&bulan=2098-12')
  assert.doesNotMatch(december, /id="daftar-tanggal"|Daftar (?:contoh )?blok|Lab contoh/)
  assert.match(december, /Ke agenda sekolah/)

  const allGroups = await readCalendar('bulan=2099-01')
  assert.doesNotMatch(allGroups, /id="daftar-tanggal"|Jadwal kelas bulan ini/)
  assert.match(allGroups, /Ke agenda sekolah/)

  const example = await readCalendar('kelas=X-A1&semester=genap')
  assert.match(example, /Contoh jadwal kelas bulan ini/)
  assert.match(example, /Sumber contoh: Peta contoh/)
  assert.doesNotMatch(example, /Daftar contoh blok/)
})
