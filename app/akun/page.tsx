import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isSession, requestStudentAuth, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import site from '../site.module.css'
import { AccountForm, AccountScreen, NisField, PasswordField } from './account-ui'
import styles from './account.module.css'

export const metadata: Metadata = { title: 'Akun siswa' }

const unavailable = { tone: 'error', text: 'Layanan akun sedang tidak tersedia. Coba lagi nanti.' } as const
const ended = { text: 'Sesi sudah berakhir. Silakan masuk lagi.' }

const messages = {
  passwordChanged: { tone: 'success', text: 'Kata sandi sudah diganti. Masuk lagi dengan kata sandi baru.' },
  logout: { tone: 'success', text: 'Kamu sudah keluar.' },
  invalid: { tone: 'error', text: 'NIS atau kata sandi tidak cocok. Jika belum pernah masuk, gunakan NIS sebagai kata sandi awal.' },
  limited: { tone: 'error', text: 'Terlalu banyak percobaan masuk. Tunggu sebentar sebelum mencoba lagi.' },
  unavailable,
  sessionEnded: ended,
} as const

const changeMessages = {
  changeInvalid: { tone: 'error', text: 'Kata sandi tidak dapat diganti. Periksa kata sandi saat ini, lalu coba lagi.' },
  changePassword: { tone: 'error', text: 'Kata sandi baru tidak memenuhi syarat. Pilih kata sandi lain.' },
  changeLimited: { tone: 'error', text: 'Terlalu banyak percobaan mengganti kata sandi. Tunggu sebentar sebelum mencoba lagi.' },
  unavailable,
} as const

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ pesan?: string | string[] }> }) {
  const config = studentAuthConfig()
  if (!config) notFound()

  const { pesan } = await searchParams
  const notice = typeof pesan === 'string' && Object.hasOwn(messages, pesan) ? messages[pesan as keyof typeof messages] : undefined
  const cookieStore = await cookies()
  const session = cookieStore.get(studentCookie(config).name)?.value
  const status = isSession(session) ? await requestStudentAuth(config, { action: 'session', session }) : null

  if (status?.status === 'ok' && status.mustChange) {
    const changeNotice = typeof pesan === 'string' && Object.hasOwn(changeMessages, pesan)
      ? changeMessages[pesan as keyof typeof changeMessages] : undefined
    return (
      <AccountScreen title="Buat kata sandi baru" lead="Akunmu sudah aktif. Sebelum memakai KATALIS, ganti kata sandi awal (NIS) dengan kata sandi sendiri."
        notice={changeNotice}>
        <AccountForm action="ubah-sandi-awal" label="Simpan kata sandi baru" labelledBy="judul-akun">
          <PasswordField name="newPassword" invalid={pesan === 'changePassword'} />
        </AccountForm>
        <p className={styles.helper}>Setelah disimpan, masuk lagi dengan NIS dan kata sandi baru.</p>
        <Link className={site.textLink} href="/" prefetch={false}>Kembali ke beranda</Link>
      </AccountScreen>
    )
  }

  if (status?.status === 'ok') {
    const changeNotice = typeof pesan === 'string' && Object.hasOwn(changeMessages, pesan)
      ? changeMessages[pesan as keyof typeof changeMessages] : undefined
    return (
      <AccountScreen title="Akun siswa" lead="Kamu sudah masuk ke KATALIS." notice={changeNotice}>
        <section className={styles.followup} aria-labelledby="ubah-sandi">
          <h2 id="ubah-sandi">Ganti kata sandi</h2>
          <p>Setelah mengganti kata sandi, kamu perlu masuk lagi di semua perangkat.</p>
          <AccountForm action="ubah-sandi" label="Simpan kata sandi baru" labelledBy="ubah-sandi">
            <PasswordField name="currentPassword" invalid={pesan === 'changeInvalid'} />
            <PasswordField name="newPassword" invalid={pesan === 'changePassword'} changing />
          </AccountForm>
        </section>
        <section className={styles.followup} aria-labelledby="judul-keluar">
          <h2 id="judul-keluar">Keluar dari akun</h2>
          <AccountForm action="keluar" label="Keluar" labelledBy="judul-keluar" secondary />
          <Link className={site.textLink} href="/" prefetch={false}>Kembali ke beranda</Link>
        </section>
      </AccountScreen>
    )
  }

  if (status?.status === 'unavailable') {
    return (
      <AccountScreen title="Akun siswa" lead="Status sesi belum bisa diperiksa." notice={unavailable}>
        <AccountForm action="keluar" label="Keluar dari akun" labelledBy="judul-akun" secondary />
        <Link className={site.textLink} href="/" prefetch={false}>Kembali ke beranda</Link>
      </AccountScreen>
    )
  }

  return (
    <AccountScreen title="Masuk akun siswa" lead="Gunakan NIS dan kata sandi akun KATALIS." notice={notice ?? (status?.status === 'invalid' ? ended : undefined)}>
      <AccountForm action="masuk" label="Masuk" labelledBy="judul-akun">
        <NisField />
        <PasswordField name="password" />
      </AccountForm>
      <p className={styles.helper}>Pertama kali masuk? Gunakan NIS sebagai kata sandi awal. Setelah masuk, kamu wajib membuat kata sandi sendiri.</p>
      <p className={styles.helper}>Lupa kata sandi? Hubungi petugas sekolah.</p>
    </AccountScreen>
  )
}
