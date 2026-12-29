import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ACCOUNT_RESULT_ID, MAX_PASSWORD, maskPhone, studentAuthConfig } from '../../../../lib/student-auth'
import { portalAccess, portalSession } from '../../../../lib/student-portal'
import { PortalIcon } from '../../../portal-icons'
import { ResultCard } from '../../../result-card'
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
  konfirmasiHapus: { tone: 'error', text: 'Centang konfirmasi untuk menghapus nomor.' },
  hapusGagal: { tone: 'error', text: 'Nomor belum bisa dihapus. Coba lagi nanti.' },
  teleponTidakBerlaku: { tone: 'error', text: 'Tulis nomor telepon yang valid, misalnya 0812 3456 7890.' },
  teleponTerbatas: { tone: 'error', text: 'Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.' },
  teleponGagal: { tone: 'error', text: 'Nomor telepon belum bisa disimpan. Coba lagi nanti.' },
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
  const notice = typeof pesan === 'string' && Object.hasOwn(notices, pesan)
    ? notices[pesan as keyof typeof notices] : undefined
  const phoneValue = phone ? (await portalSession()).phone : null
  if (phone && phoneValue && pesan === 'teleponTersimpan') {
    return <ResultCard kind="Simpan" maskedPhone={maskPhone(phoneValue)} title="Nomor tersimpan" href="/akun/kelola/telepon" action="Kelola nomor">
      Nomor ini bisa kamu ubah atau hapus kapan saja dari Akun.
    </ResultCard>
  }
  if (phone && !phoneValue && pesan === 'teleponDihapus') {
    return <ResultCard kind="Hapus" title="Nomor sudah dihapus" href="/akun" action="Kembali ke Akun">
      Nomor telepon sudah dihapus dari akun. Kamu bisa menambahkannya lagi nanti.
    </ResultCard>
  }
  if (!phone && pesan === 'sandiBerubah') {
    return <ResultCard kind="Sandi" title="Kata sandi tersimpan" href="/akun" action="Kembali ke Akun">
      Gunakan kata sandi baru saat masuk kembali ke KATALIS.
    </ResultCard>
  }
  const stored = phoneValue ? `Nomor tersimpan · ${maskPhone(phoneValue)}` : null

  return (
    <main id="konten" tabIndex={-1} className={styles.manage} data-account-manage={bagian} data-stored={stored ? '' : undefined}>
      <a className={styles.back} href="/akun#akses-akun">Kembali ke Akun</a>
      <div className={styles.panel} data-enter="">
      <h1>{phone ? <><span className={styles.mobile}>{stored ? 'Kelola akun' : 'Tambah nomor telepon'}</span><span className={styles.desktop}>Nomor telepon</span></> : 'Ganti kata sandi'}</h1>
      {notice && (
        <p id={ACCOUNT_RESULT_ID} tabIndex={-1} className={account.notice} data-tone={notice.tone}>{notice.text}</p>
      )}
      {phone ? (
        <>
        <form className={styles.phoneCard} method="post"
          action="/akun/tindakan/telepon" aria-labelledby="judul-telepon">
          {stored && <p id="tersimpan" className={styles.stored}>{stored}</p>}
          <div className={account.field}>
            <label id="judul-telepon" htmlFor="nomor">{stored ? <><span className={styles.mobile}>Nomor telepon</span><span className={styles.desktop}>Nomor baru</span></> : 'Nomor telepon'}</label>
            <input id="nomor" name="nomor" type="tel" placeholder={stored ?? ''} aria-describedby={stored ? 'tersimpan' : 'format-nomor privasi-nomor'}
              autoComplete="tel" inputMode="tel" maxLength={20} required />
          </div>
          {!stored && <>
            <p id="format-nomor">Gunakan 8–15 angka. Boleh diawali +62.</p>
            <div className={styles.privacy} id="privasi-nomor">
              <h2>Nomor ini opsional</h2>
              <p>Admin sekolah dapat mengunduh nama dan nomor lengkapmu untuk menghubungimu terkait kegiatan sekolah.</p>
            </div>
          </>}
          <button type="submit">Simpan nomor<PortalIcon name="arrow" /></button>
        </form>
        {phoneValue && (
            <form className={styles.remove} method="post" action="/akun/tindakan/hapus-telepon" aria-label="Hapus nomor telepon">
              <h2>Hapus nomor telepon</h2>
              <p>Nomor di akunmu akan dihapus. Salinan yang sudah diunduh admin sekolah tidak ikut terhapus.</p>
              <label><input type="checkbox" name="konfirmasi" value="hapus" required /> Ya, hapus nomor saya.</label>
              <button type="submit">Hapus nomor<PortalIcon name="arrow" /></button>
            </form>
        )}
        </>
      ) : (
        <>
          <form className={styles.passwordCard} method="post"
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
            <p id="panduan-sandi">Sandi baru minimal 8 karakter. Gunakan sandi yang berbeda dari sandi saat ini.</p>
            <p className={styles.help}>Lupa kata sandi? Hubungi petugas sekolah.</p>
            <button type="submit">Simpan kata sandi<PortalIcon name="arrow" /></button>
          </form>
        </>
      )}
      </div>
    </main>
  )
}
