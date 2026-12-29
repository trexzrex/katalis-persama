import type { Metadata } from 'next'
import { MotionArt } from '../motion-art'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import {
  REGISTRATION_RESULT, registrationConfig, registrationPath, requestRegistrationList,
} from '../../lib/competition-registration'
import { APPLICATION_RESULT, applicationConfig } from '../../lib/school-application'
import { portalDestination } from '../../lib/portal-destination'
import { ACCOUNT_RESULT_ID, isSession, maskPhone, studentAuthConfig, studentCookie } from '../../lib/student-auth'
import { portalSession } from '../../lib/student-portal'
import { ReactionMark } from '../brand'
import { PortalIcon } from '../portal-icons'
import site from '../site.module.css'
import { AccountForm, AccountScreen, NisField, PasswordField } from './account-ui'
import { DecisionBadge } from './decision-badge'
import applications from './applications.module.css'

export const metadata: Metadata = { title: 'Akun siswa' }

const unavailable = { tone: 'error', text: 'Layanan akun sedang tidak tersedia. Coba lagi nanti.' } as const
const ended = { text: 'Sesi sudah berakhir. Silakan masuk lagi.' }

const messages = {
  logout: { tone: 'success', text: 'Kamu sudah keluar.' },
  sandiBerubah: { tone: 'success', text: 'Kata sandi diperbarui. Gunakan kata sandi baru saat masuk berikutnya.' },
  teleponTersimpan: { tone: 'success', text: 'Nomor telepon diperbarui.' },
  teleponDihapus: { tone: 'success', text: 'Nomor telepon sudah dihapus.' },
  teleponTidakBerlaku: { tone: 'error', text: 'Periksa lagi nomor telepon.' },
  teleponTerbatas: { tone: 'error', text: 'Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.' },
  teleponGagal: { tone: 'error', text: 'Nomor telepon belum bisa disimpan. Coba lagi nanti.' },
  invalid: { tone: 'error', text: 'Tidak bisa masuk. Periksa NIS yang terdaftar dan kata sandi.' },
  limited: { tone: 'error', text: 'Terlalu banyak percobaan masuk. Tunggu sebentar sebelum mencoba lagi.' },
  unavailable,
  sessionEnded: ended,
} as const

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ riwayat?: string; pesan?: string | string[]; lanjut?: string | string[]; daftar?: string | string[]; tujuan?: string | string[]; ulang?: string | string[] }> }) {
  const config = studentAuthConfig()
  if (!config) notFound()

  const { pesan, lanjut, daftar, tujuan, ulang } = await searchParams
  const target = portalDestination(tujuan)
  const application = lanjut === 'pengajuan' && applicationConfig() !== null
  const registrationSettings = registrationConfig()
  const registration = registrationSettings && registrationPath(daftar)
  const notice = typeof pesan === 'string' && Object.hasOwn(messages, pesan) ? messages[pesan as keyof typeof messages] : undefined
  const { status, name, phone, schoolClass } = await portalSession()
  const history = (await searchParams).riwayat === '1'

  if (status === 'ok') {
    if (target && !registration && !application) redirect(target)
    const session = (await cookies()).get(studentCookie(config).name)?.value
    const list = registrationSettings && isSession(session) ? await requestRegistrationList(registrationSettings, session) : null
    const entries = list?.status === 'listed' ? list.entries : []
    const listFailed = list?.status === 'unavailable' || list?.status === 'invalid'
    return (
      <AccountScreen account resultInContent={listFailed} notice={notice} title={name ? `Halo, ${name}` : 'Akun siswa'} lead={`${schoolClass ? `Kelas ${schoolClass} · ` : ''}SMK SMAK Makassar`}>
        {pesan === 'sandiBerubah' && <MotionArt kind="Sandi" />}
        {pesan === 'teleponTersimpan' && <MotionArt kind="Simpan" />}
        {pesan === 'teleponDihapus' && <MotionArt kind="Hapus" />}
        {application && <a className={site.button} href={APPLICATION_RESULT}>Lanjut ke pengajuan uji</a>}
        {registration && <a className={site.button} href={`${registration}#${REGISTRATION_RESULT}`}>Lanjut ke pengajuan lomba</a>}
        <div className={applications.accountColumns} data-history={history || undefined}>
          <div className={applications.accountHistory}>
            <section className={applications.accountSection} aria-labelledby="judul-pengajuan">
            <div className="history-title">{history ? <h1 id="judul-pengajuan">Riwayat pengajuan</h1> : <h2 id="judul-pengajuan">Pengajuan terbaru</h2>}
              {(history || entries.length > 0) && <a href={history ? '/akun' : '/akun?riwayat=1'}>{history ? '‹ Kembali ke Akun' : 'Lihat riwayat ›'}</a>}
            </div>
            {history && !listFailed && <p>{entries.length} pengajuan · Terbaru lebih dulu</p>}
            {entries.length ? (
              <ul className={applications.entryList} role="list">
                {(history ? entries : entries.slice(0,2)).map(({ slug, title, decision, receivedAt }) => (
                  <li key={slug} className={`${applications.card} ${applications.entry}`}>
                    <div className={applications.entryTitle}>
                      <h3>{title}</h3>
                      {history && receivedAt && <time dateTime={receivedAt}>{new Date(receivedAt).toLocaleDateString('id-ID',{ dateStyle:'long', timeZone:'Asia/Makassar' })}</time>}
                    </div>
                    <DecisionBadge decision={decision} />
                    <div className={applications.entryAction}>
                      <a className={applications.actionLink} aria-label={`Lihat bukti pengajuan ${title}`} href={`${registrationPath(slug)}#${REGISTRATION_RESULT}`}>Bukti →</a>
                    </div>
                  </li>
                ))}
              </ul>
            ) : list?.status === 'listed' ? (
              <>
                <div className={`${applications.card} ${applications.empty}`}>
                  <h3>Belum ada pengajuan</h3>
                  <p className={applications.muted}>Bukti akan muncul setelah KATALIS menerima pengajuanmu.</p>
                </div>
                <a className={applications.actionLink} href="/lomba">Buka katalog</a>
              </>
            ) : listFailed ? (
              <>
                <div className={`${applications.card} ${applications.empty}`}>
                  <h3 id={ACCOUNT_RESULT_ID} tabIndex={-1}>Pengajuan belum bisa dimuat</h3>
                  <p className={applications.muted}>Coba muat ulang untuk memeriksa pengajuan yang tersimpan.</p>
                </div>
                 <form action={`/akun#${ACCOUNT_RESULT_ID}`} method="get" aria-labelledby={ACCOUNT_RESULT_ID}>
                   {ulang !== '1' && <input type="hidden" name="ulang" value="1" />}
                   <button type="submit" className={`${applications.actionLink} ${applications.retry}`}>Muat ulang</button>
                </form>
              </>
            ) : (
              <>
                <div className={`${applications.card} ${applications.empty}`}>
                  <h3>Bukti belum bisa dilihat dari Akun</h3>
                  <p className={applications.muted}>Akses bukti dari Akun belum tersedia.</p>
                </div>
                <a className={applications.actionLink} href="/lomba">Buka katalog</a>
              </>
            )}
            </section>
          </div>
          <section className={`${applications.accountSection} ${applications.accountAccess}`} aria-labelledby="akses-akun">
             <h2 id="akses-akun" tabIndex={-1}>Kelola akun</h2>
             <a className={applications.manageLink} href="/akun/kelola/telepon" aria-labelledby="kelola-telepon" aria-describedby="status-telepon">
               <span className={applications.manageIcon}><PortalIcon name="phone" /></span>
               <span className={applications.manageLabel}>
                 <span id="kelola-telepon">{phone ? 'Nomor telepon' : 'Tambah nomor telepon'}</span>
                 <span id="status-telepon" className={applications.muted}>{phone ? maskPhone(phone) : 'Belum ada nomor'}</span>
               </span>
               <PortalIcon name="chevronRight" className={applications.manageChevron} />
             </a>
             <a className={applications.manageLink} href="/akun/kelola/sandi">
               <span className={applications.manageIcon}><PortalIcon name="lock" /></span>
               <span>Ganti kata sandi</span>
               <PortalIcon name="chevronRight" className={applications.manageChevron} />
             </a>
            <AccountForm action="keluar" label="Keluar dari akun" labelledBy="akses-akun" secondary />
          </section>
        </div>
        <section className={applications.about} aria-labelledby="tentang-katalis">
          <ReactionMark className={applications.aboutMark} />
          <h2 id="tentang-katalis">Tentang KATALIS</h2>
          <div className={applications.aboutSchool}>
            <p>SMK SMAK Makassar</p>
            <p>Dikelola Persama</p>
          </div>
        </section>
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

  const loginNotice = notice ?? (status === 'invalid' ? ended : undefined)
  return (
    <AccountScreen login title="Selamat datang kembali!" lead="Masuk dengan akun sekolahmu." notice={loginNotice}
      animateLoginMark={!loginNotice && pesan === undefined && lanjut === undefined && daftar === undefined && tujuan === undefined}>
      {application && <p>Gunakan NIS dan kata sandi yang diberikan sekolah.</p>}
      <AccountForm action="masuk" label="MASUK" labelledBy="judul-akun">
        {application && <input type="hidden" name="lanjut" value="pengajuan" />}
        {registration && typeof daftar === 'string' && <input type="hidden" name="daftar" value={daftar} />}
        {target && <input type="hidden" name="tujuan" value={target} />}
        <NisField />
        <PasswordField />
      </AccountForm>
    </AccountScreen>
  )
}
