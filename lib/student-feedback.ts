import { isPhone } from './phone.ts'

const required: Record<string, string> = {
  kelas: 'Pilih kelompok kelas.', nis: 'Masukkan NIS.', password: 'Masukkan kata sandi.',
  current: 'Masukkan kata sandi saat ini.', next: 'Masukkan kata sandi baru.',
  confirm: 'Ulangi kata sandi baru.', nomor: 'Masukkan nomor telepon.',
  konfirmasi: 'Centang konfirmasi untuk menghapus nomor.',
  identitas: 'Pilih cara menampilkan nama.', pesan: 'Tulis pesan aspirasi.',
}

export function fieldError(name: string, value: string, fields: URLSearchParams) {
  if (!value || (['pesan', 'nomor'].includes(name) && !value.trim())) return required[name] ?? 'Lengkapi kolom ini.'
  if (name === 'nis' && !/^\d+$/.test(value)) return 'NIS hanya boleh berisi angka.'
  if (name === 'nomor' && !isPhone(value.trim())) return 'Gunakan 8–15 angka, misalnya 0812 3456 7890.'
  if (name === 'next' && value.length < 8) return 'Gunakan minimal 8 karakter.'
  if (name === 'next' && value === fields.get('current')) return 'Sandi baru harus berbeda dari sandi saat ini.'
  if (name === 'confirm' && value !== fields.get('next')) return 'Kedua sandi baru harus sama.'
  return ''
}

const failures: Record<string, string> = {
  invalid: 'NIS atau kata sandi salah. Periksa kembali.',
  limited: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  unavailable: 'Layanan belum tersedia. Coba lagi nanti.',
  sandiLama: 'Periksa kembali kata sandi saat ini.',
  sandiTidakBerlaku: 'Periksa kembali kata sandi baru.',
  sandiGagal: 'Perubahan kata sandi belum bisa dikonfirmasi. Periksa akunmu.',
  teleponGagal: 'Nomor belum bisa disimpan. Coba lagi.',
  hapusGagal: 'Nomor belum bisa dihapus. Coba lagi.',
  gagal: 'Pengiriman aspirasi belum bisa dikonfirmasi. Pesanmu masih ada di formulir.',
  pesan: 'Pesan belum terkirim. Coba persingkat isi pesan.',
}

export async function postAccount(url: URL, fields: URLSearchParams) {
  const response = await fetch(url, {
    method: 'POST', body: fields, headers: { Accept: 'application/json' },
    mode: 'same-origin', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error('Request failed')
  const { location } = await response.json()
  if (typeof location !== 'string' || !location.startsWith('/')) throw new Error('Invalid destination')
  const target = new URL(location, url)
  if (target.origin !== url.origin) throw new Error('Invalid origin')
  const code = target.searchParams.get('pesan') ?? ''
  const error = code.endsWith('Terbatas') ? failures.limited : failures[code]
  // Logout clears the cookie even if the upstream service is unavailable.
  if (error && !url.pathname.endsWith('/keluar')) return { error }
  // A fragment-only navigation would leave the signed-out document on screen.
  if (target.pathname === '/akun' && !target.search && target.hash === '#hasil-akun') {
    target.hash = ''
  }
  return { destination: target.href }
}
