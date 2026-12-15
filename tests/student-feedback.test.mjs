import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fieldError, postAccount } from '../lib/student-feedback.ts'

test('validation covers required groups, account details and whitespace-only messages', () => {
  const values = new URLSearchParams({ current: 'sandi123', next: 'sandi123' })
  for (const name of ['kelas','nis','password','current','next','confirm','pesan','identitas','konfirmasi','nomor']) {
    assert.ok(fieldError(name, '', values))
  }
  assert.match(fieldError('pesan', '   ', values), /pesan/i)
  assert.match(fieldError('next', 'sandi123', values), /berbeda/)
  assert.match(fieldError('confirm', 'sandi456', values), /sama/)
  assert.match(fieldError('nis', '12A', values), /angka/)
  assert.ok(fieldError('nomor', '123', values))
  assert.equal(fieldError('nomor', '+62 812-3456-7890', values), '')
})

test('successful login reloads the account document even when already on /akun', async t => {
  const url = new URL('https://example.test/akun/tindakan/masuk')
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ location: '/akun#hasil-akun' }))
  assert.equal((await postAccount(url, new URLSearchParams())).destination, 'https://example.test/akun')
  request.mock.mockImplementation(async () => Response.json({ location: '/lomba/uji#form' }))
  assert.equal((await postAccount(url, new URLSearchParams())).destination, 'https://example.test/lomba/uji#form')
})

test('network and service failure allow explicit retry with the original fields', async t => {
  const url = new URL('https://example.test/akun/tindakan/aspirasi')
  const fields = new URLSearchParams({ pesan: 'Uji', identitas: 'tanpa-nama' })
  const request = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline') })
  await assert.rejects(postAccount(url, fields))
  request.mock.mockImplementation(async () => Response.json({ location: '/aspirasi?pesan=gagal' }))
  assert.ok((await postAccount(url, fields)).error)
  request.mock.mockImplementation(async () => Response.json({ location: '/aspirasi?pesan=terkirim' }))
  assert.equal((await postAccount(url, fields)).destination, 'https://example.test/aspirasi?pesan=terkirim')
  assert.equal(request.mock.callCount(), 3)
  assert.equal(request.mock.calls[2].arguments[1].body.get('pesan'), 'Uji')
})
