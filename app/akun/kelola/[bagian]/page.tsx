import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ACCOUNT_RESULT_ID, MAX_PASSWORD, studentAuthConfig } from '../../../../lib/student-auth'
import { portalAccess } from '../../../../lib/student-portal'
import { PortalIcon } from '../../../portal-icons'
import site from '../../../site.module.css'
import account from '../../account.module.css'
import styles from '../manage.module.css'

export const metadata: Metadata = { title: 'Kelola akun' }

const notices = {
  sandiLama: { tone: 'error', text: 'Kata sandi saat ini tidak cocok.' },
  sandiPendek: { tone: 'error', text: 'Sandi baru minimal 8 karakter.' },
  sandiBeda: { tone: 'error', text: 'Konfirmasi kata sandi belum sama.' },
  sandiSama: { tone: 'error', text: 'Sandi baru harus berbeda dari kata sandi saat ini.' },
  sandiTidakBerlaku: { tone: 'error', text: 'Periksa lagi isian kata sandi.' },
  sandiTerbatas: { tone: 'error', text: 'Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.' },
  sandiGagal: { tone: 'error', text: 'Kata sandi belum bisa disimpan. Coba lagi nanti.' },
} as const

export default async function ManageAccountPage({ params, searchParams }: PageProps<'/akun/kelola/[bagian]'>) {
  const { bagian } = await params
  const { pesan } = await searchParams
  const phone = bagian === 'telepon'
  if ((!phone && bagian !== 'sandi') || !studentAuthConfig()) notFound()

  const access = await portalAccess()
  if (access !== 'ok') {
    redirect(`/akun${access === 'invalid' ? '?pesan=sessionEnded' : ''}#${ACCOUNT_RESULT_ID}`)
  }
  const notice = !phone && typeof pesan === 'string' && Object.hasOwn(notices, pesan)
    ? notices[pesan as keyof typeof notices] : undefined

  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${styles.manage}`} data-account-manage={bagian}>
      <header className={styles.header}>
        <a className={`${site.textLink} ${styles.back}`} href="/akun#akses-akun">
          <PortalIcon name="back" />{phone ? 'Kembali' : 'Kembali ke Akun'}
        </a>
        <h1>{phone ? 'Kelola akun' : 'Ganti kata sandi'}</h1>
      </header>
      {phone ? (
        <section className={`${account.form} ${styles.card} ${styles.phoneCard}`} aria-labelledby="judul-telepon">
          <div className={styles.cardHeading}>
            <h2 id="judul-telepon">Tambah nomor telepon</h2>
            <p>Penyimpanan belum tersedia.</p>
          </div>
          <div className={`${account.field} ${styles.phoneField}`}>
            <label htmlFor="nomor">Nomor telepon</label>
            <input id="nomor" type="tel" placeholder="Masukkan nomor telepon" autoComplete="off" disabled />
          </div>
          <button className={`${site.button} ${styles.tealButton}`} type="button" disabled>Simpan nomor</button>
        </section>
      ) : (
        <>
          <div className={styles.caption} id="panduan-sandi">
            <p>Sandi baru minimal 8 karakter.</p>
            <p>Lupa kata sandi? Hubungi petugas sekolah.</p>
          </div>
          {notice && (
            <p id={ACCOUNT_RESULT_ID} tabIndex={-1} className={account.notice} data-tone={notice.tone}>{notice.text}</p>
          )}
          <form className={`${account.form} ${styles.card} ${styles.passwordCard}`} method="post"
            action="/akun/tindakan/sandi" aria-describedby="panduan-sandi">
            <div className={`${account.field} ${styles.passwordField}`}>
              <label htmlFor="sandi-saat-ini">Kata sandi saat ini</label>
              <input id="sandi-saat-ini" name="current" type="password" placeholder="Masukkan kata sandi"
                autoComplete="current-password" maxLength={MAX_PASSWORD} required />
            </div>
            <div className={`${account.field} ${styles.passwordField}`}>
              <label htmlFor="sandi-baru">Kata sandi baru</label>
              <input id="sandi-baru" name="next" type="password" placeholder="Masukkan kata sandi baru"
                autoComplete="new-password" minLength={8} maxLength={MAX_PASSWORD} required />
            </div>
            <div className={`${account.field} ${styles.passwordField}`}>
              <label htmlFor="konfirmasi-sandi">Konfirmasi kata sandi baru</label>
              <input id="konfirmasi-sandi" name="confirm" type="password" placeholder="Ulangi kata sandi baru"
                autoComplete="new-password" minLength={8} maxLength={MAX_PASSWORD} required />
            </div>
            <button className={`${site.button} ${styles.rubyButton}`} type="submit">Simpan kata sandi</button>
          </form>
        </>
      )}
    </main>
  )
}
