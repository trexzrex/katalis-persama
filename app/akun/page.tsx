import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import {
  REGISTRATION_RESULT, registrationConfig, registrationDecisionLabel, registrationPath, requestRegistrationList,
} from '../../lib/competition-registration'
import { APPLICATION_RESULT, applicationConfig } from '../../lib/school-application'
import { portalDestination } from '../../lib/portal-destination'
import { isSession, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import { portalAccess } from '../../lib/student-portal'
import site from '../site.module.css'
import { AccountForm, AccountScreen, NisField, PasswordField } from './account-ui'
import styles from './account.module.css'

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

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ pesan?: string | string[]; lanjut?: string | string[]; daftar?: string | string[]; tujuan?: string | string[] }> }) {
  const config = studentAuthConfig()
  if (!config) notFound()

  const { pesan, lanjut, daftar, tujuan } = await searchParams
  const target = portalDestination(tujuan)
  const application = lanjut === 'pengajuan' && applicationConfig() !== null
  const registrationSettings = registrationConfig()
  const registration = registrationSettings && registrationPath(daftar)
  const notice = typeof pesan === 'string' && Object.hasOwn(messages, pesan) ? messages[pesan as keyof typeof messages] : undefined
  const status = await portalAccess()

  if (status === 'ok') {
    if (target && !registration && !application) redirect(target)
    const session = (await cookies()).get(studentCookie(config).name)?.value
    const list = registrationSettings && isSession(session) ? await requestRegistrationList(registrationSettings, session) : null
    return (
      <AccountScreen title="Akun siswa" lead="Kamu sudah masuk ke KATALIS.">
        {application && <a className={site.button} href={APPLICATION_RESULT}>Lanjut ke pengajuan uji</a>}
        {registration && <a className={site.button} href={`${registration}#${REGISTRATION_RESULT}`}>Lanjut ke pengajuan lomba</a>}
        {list?.status === 'listed' && (
          <section className={styles.registrations} aria-labelledby="judul-pengajuan">
            <h2 id="judul-pengajuan">Pengajuan lomba</h2>
            {list.entries.length ? (
              <ul>
                {list.entries.map(({ slug, title, decision }) => (
                  <li key={slug}>
                    <a className={site.textLink} href={`${registrationPath(slug)}#${REGISTRATION_RESULT}`}>{title}</a>
                    <p>{registrationDecisionLabel[decision]}</p>
                  </li>
                ))}
              </ul>
            ) : <p>Belum ada pengajuan lewat sekolah.</p>}
          </section>
        )}
        {(list?.status === 'invalid' || list?.status === 'unavailable') && (
          <p className={styles.notice}>Status pengajuan belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.</p>
        )}
        <a className={site.textLink} href="/lomba">Lihat katalog lomba</a>
        <AccountForm action="keluar" label="Keluar dari akun" labelledBy="judul-akun" secondary />
      </AccountScreen>
    )
  }

  if (status === 'unavailable') {
    return (
      <AccountScreen title="Akun siswa" lead="Status sesi belum bisa diperiksa." notice={unavailable}>
        <AccountForm action="keluar" label="Keluar dari akun" labelledBy="judul-akun" secondary />
      </AccountScreen>
    )
  }

  return (
    <AccountScreen title="Masuk ke KATALIS" lead="Masuk untuk melihat lomba dan kalender kelas. Isi kedua kolom dengan NIS yang sama." notice={notice ?? (status === 'invalid' ? ended : undefined)}>
      {application && <p>Gunakan NIS dan kata sandi yang diberikan sekolah.</p>}
      <AccountForm action="masuk" label="Masuk" labelledBy="judul-akun">
        {application && <input type="hidden" name="lanjut" value="pengajuan" />}
        {registration && typeof daftar === 'string' && <input type="hidden" name="daftar" value={daftar} />}
        {target && <input type="hidden" name="tujuan" value={target} />}
        <NisField />
        <PasswordField />
      </AccountForm>
    </AccountScreen>
  )
}
