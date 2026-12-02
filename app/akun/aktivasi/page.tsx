import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { activationProof, activationReference, requestStudentAuth, studentAuthConfig, studentCookie } from '../../../lib/student-auth'
import site from '../../site.module.css'
import { AccountForm, AccountScreen, NisField, PasswordField } from '../account-ui'
import styles from '../account.module.css'

export const metadata: Metadata = { title: 'Aktivasi akun siswa' }

const saveMessages = {
  activationInvalid: { tone: 'error', text: 'Aktivasi gagal. Periksa NIS dan kata sandi awal, lalu coba lagi.' },
  password: { tone: 'error', text: 'Kata sandi baru tidak memenuhi syarat. Pilih kata sandi lain.' },
  limited: { tone: 'error', text: 'Terlalu banyak percobaan. Tunggu sebelum mencoba lagi. Jika referensi kedaluwarsa, mulai ulang bersama petugas.' },
  unavailable: { tone: 'error', text: 'Layanan akun sedang tidak tersedia. Coba lagi nanti.' },
} as const

const checkMessages = {
  waiting: { text: 'Belum disetujui. Cek lagi setelah petugas menyetujui aktivasi.' },
  unavailable: saveMessages.unavailable,
} as const

const expired = { text: 'Referensi tidak tersedia atau sudah kedaluwarsa. Mulai ulang bersama petugas jika perlu.' }

export default async function ActivationPage({ searchParams }: {
  searchParams: Promise<{ cek?: string | string[]; pesan?: string | string[] }>
}) {
  const config = studentAuthConfig()
  if (!config) notFound()

  const { cek, pesan } = await searchParams
  const cookieStore = await cookies()
  const proof = activationProof(cookieStore.get(studentCookie(config, 'activation').name)?.value)
  // A check is a read-only lookup; the URL flag only asks the server to do it.
  const status = proof && cek === '1' ? (await requestStudentAuth(config, { action: 'status', proof })).status : null

  if (!proof || status === 'expired') {
    return (
      <AccountScreen title="Aktivasi akun siswa" lead="Mulai aktivasi saat petugas siap memeriksa identitasmu." notice={expired}>
        <AccountForm action="mulai" label="Mulai aktivasi" />
        <a className={site.textLink} href="/akun">Kembali ke halaman masuk</a>
      </AccountScreen>
    )
  }

  if (status === 'approved') {
    const notice = typeof pesan === 'string' && Object.hasOwn(saveMessages, pesan) ? saveMessages[pesan as keyof typeof saveMessages] : undefined
    return (
      <AccountScreen title="Buat kata sandi baru" lead="Petugas sudah menyetujui aktivasi. Lengkapi formulir untuk mengaktifkan akunmu." notice={notice}>
        <AccountForm action="aktifkan" label="Simpan dan aktifkan akun" labelledBy="judul-akun">
          <NisField />
          <PasswordField name="initialPassword" />
          <PasswordField name="newPassword" invalid={pesan === 'password'} />
        </AccountForm>
        <a className={site.textLink} href="/akun">Kembali ke halaman masuk</a>
      </AccountScreen>
    )
  }

  return (
    <AccountScreen title="Tunjukkan referensi ke petugas" lead="Petugas akan memeriksa identitasmu dan menyetujui aktivasi di Webpersama."
      notice={status ? checkMessages[status] : undefined}>
      <dl className={styles.reference}>
        <dt>Referensi aktivasi</dt>
        <dd><code>{activationReference(proof)}</code></dd>
      </dl>
      <p className={styles.helper}>Referensi berlaku 10 menit. Tetap gunakan browser ini; kamu tidak perlu mengetik referensi.</p>
      <AccountForm action="cek" label="Cek persetujuan" labelledBy="judul-akun" />
      <section className={styles.followup} aria-labelledby="referensi-baru">
        <h2 id="referensi-baru">Perlu referensi baru?</h2>
        <p>Jika waktunya habis, mulai ulang dan tunjukkan referensi baru ke petugas.</p>
        <AccountForm action="mulai" label="Mulai ulang aktivasi" labelledBy="referensi-baru" secondary />
        <a className={site.textLink} href="/akun">Kembali ke halaman masuk</a>
      </section>
    </AccountScreen>
  )
}
