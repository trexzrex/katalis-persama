import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ACCOUNT_RESULT_ID, studentAuthConfig } from '../../../../lib/student-auth'
import { portalAccess } from '../../../../lib/student-portal'
import { PortalIcon } from '../../../portal-icons'
import site from '../../../site.module.css'
import account from '../../account.module.css'
import styles from '../manage.module.css'

export const metadata: Metadata = { title: 'Kelola akun' }

const passwordFields = [
  ['sandi-saat-ini', 'Kata sandi saat ini'],
  ['sandi-baru', 'Kata sandi baru'],
  ['konfirmasi-sandi', 'Konfirmasi kata sandi baru'],
] as const

export default async function ManageAccountPage({ params }: PageProps<'/akun/kelola/[bagian]'>) {
  const { bagian } = await params
  const phone = bagian === 'telepon'
  if ((!phone && bagian !== 'sandi') || !studentAuthConfig()) notFound()

  const access = await portalAccess()
  if (access !== 'ok') {
    redirect(`/akun${access === 'invalid' ? '?pesan=sessionEnded' : ''}#${ACCOUNT_RESULT_ID}`)
  }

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
          <div className={styles.caption}>
            <p>Sandi baru minimal 8 karakter.</p>
            <p>Penyimpanan belum tersedia. Untuk bantuan, hubungi petugas sekolah.</p>
          </div>
          <div className={`${account.form} ${styles.card} ${styles.passwordCard}`}>
            {passwordFields.map(([id, label]) => (
              <div className={`${account.field} ${styles.passwordField}`} key={id}>
                <label htmlFor={id}>{label}</label>
                <input id={id} type="password" placeholder="Masukkan kata sandi" autoComplete="off" disabled />
              </div>
            ))}
            <button className={`${site.button} ${styles.rubyButton}`} type="button" disabled>Simpan kata sandi</button>
          </div>
        </>
      )}
    </main>
  )
}
