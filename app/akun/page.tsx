import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { REGISTRATION_RESULT, registrationConfig, registrationPath } from '../../lib/competition-registration'
import { APPLICATION_RESULT, applicationConfig } from '../../lib/school-application'
import { isSession, requestStudentAuth, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import site from '../site.module.css'
import { AccountForm, AccountScreen, NisField, PasswordField } from './account-ui'

export const metadata: Metadata = { title: 'Akun siswa' }

const unavailable = { tone: 'error', text: 'Layanan akun sedang tidak tersedia. Coba lagi nanti.' } as const
const ended = { text: 'Sesi sudah berakhir. Silakan masuk lagi.' }

const messages = {
  logout: { tone: 'success', text: 'Kamu sudah keluar.' },
  invalid: { tone: 'error', text: 'Tidak bisa masuk. Periksa NIS yang terdaftar dan isi kata sandi dengan NIS yang sama.' },
  limited: { tone: 'error', text: 'Terlalu banyak percobaan masuk. Tunggu sebentar sebelum mencoba lagi.' },
  unavailable,
  sessionEnded: ended,
} as const

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ pesan?: string | string[]; lanjut?: string | string[]; daftar?: string | string[] }> }) {
  const config = studentAuthConfig()
  if (!config) notFound()

  const { pesan, lanjut, daftar } = await searchParams
  const application = lanjut === 'pengajuan' && applicationConfig() !== null
  const registration = registrationConfig() && registrationPath(daftar)
  const notice = typeof pesan === 'string' && Object.hasOwn(messages, pesan) ? messages[pesan as keyof typeof messages] : undefined
  const cookieStore = await cookies()
  const session = cookieStore.get(studentCookie(config).name)?.value
  const status = isSession(session) ? await requestStudentAuth(config, { action: 'session', session }) : null

  if (status?.status === 'ok') {
    return (
      <AccountScreen title="Akun siswa" lead="Kamu sudah masuk ke KATALIS.">
        {application && <a className={site.button} href={APPLICATION_RESULT}>Lanjut ke pengajuan uji</a>}
        {registration && <a className={site.button} href={`${registration}#${REGISTRATION_RESULT}`}>Lanjut ke pengajuan lomba</a>}
        <Link className={site.textLink} href="/" prefetch={false}>Kembali ke beranda</Link>
        <AccountForm action="keluar" label="Keluar dari akun" labelledBy="judul-akun" secondary />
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
    <AccountScreen title="Masuk akun siswa" lead="Isi kedua kolom dengan NIS yang sama." notice={notice ?? (status?.status === 'invalid' ? ended : undefined)}>
      {application && <p>Gunakan NIS dan kata sandi yang diberikan sekolah.</p>}
      <AccountForm action="masuk" label="Masuk" labelledBy="judul-akun">
        {application && <input type="hidden" name="lanjut" value="pengajuan" />}
        {registration && typeof daftar === 'string' && <input type="hidden" name="daftar" value={daftar} />}
        <NisField />
        <PasswordField />
      </AccountForm>
    </AccountScreen>
  )
}
