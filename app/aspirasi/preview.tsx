import { PortalIcon } from '../portal-icons'
import Link from 'next/link'
import { Entrance } from '../entrance'
import site from '../site.module.css'
import styles from './preview.module.css'

const identities = [
  { value: 'tanpa-nama', label: 'Tanpa nama', description: 'Nama tidak disertakan pada pesan.' },
  { value: 'dengan-nama', label: 'Dengan nama', description: 'Nama dari akun ikut terlihat oleh petugas penerima.' },
] as const

export function AspirasiPreview({ accountName, sent, failed }: {
  accountName: string | null
  sent: boolean
  failed: boolean
}) {
  if (sent) {
    return (
      <main id="konten" data-aspirasi-preview tabIndex={-1} className={`${site.container} ${styles.received}`}>
        <Entrance />
        <svg data-enter="" aria-hidden="true" width="74" height="70" viewBox="0 0 74 70" className={styles.envelope}>
          <circle cx="36" cy="34" r="34" className={styles.envelopeHalo} />
          <path d="M14 19h43v30H14z" fill="white" stroke="currentColor" strokeWidth="2" />
          <path d="m14 19 21.5 16L57 19" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="58" cy="54" r="13" fill="currentColor" stroke="white" strokeWidth="2" />
          <path d="m51 54 5 5 9-10" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 tabIndex={-1}>Aspirasi terkirim</h1>
        <p>Pesanmu sudah disimpan dan akan dibaca petugas sekolah.</p>
        <a className={styles.another} href="/aspirasi">Kirim aspirasi lain</a>
        <Link className={site.textLink} href="/" prefetch={false}>Kembali ke Beranda</Link>
      </main>
    )
  }

  return (
    <main id="konten" data-aspirasi-preview tabIndex={-1} className={`${site.container} ${styles.page}`}>
      <div className={styles.intro}>
        <h1 tabIndex={-1}>Kirim Aspirasi</h1>
        <p>Sampaikan saran atau masukan tentang sekolah.</p>
      </div>
      <aside className={styles.privacy} aria-labelledby="judul-penerima">
        <div className={styles.recipient}>
          <PortalIcon name="lock" />
          <div>
            <h2 id="judul-penerima">Siapa yang membaca?</h2>
            <p>Petugas sekolah yang ditunjuk dapat membaca pesan ini.</p>
          </div>
        </div>
        <p className={styles.direct}>Untuk laporan mendesak atau sensitif, hubungi guru atau petugas sekolah secara langsung.</p>
      </aside>
      <form className={styles.form} method="post" action="/akun/tindakan/aspirasi">
        {failed && <p className={styles.error} role="alert">Aspirasi belum tersimpan. Coba kirim lagi.</p>}
        <fieldset className={styles.identities} aria-describedby="petunjuk-identitas">
          <legend>Bagaimana nama ditampilkan?</legend>
          <div className={styles.options}>
            {identities.map(({ value, label, description }) => {
              const nameMissing = value === 'dengan-nama' && !accountName
              return (
                <label className={styles.option} key={value} data-unavailable={nameMissing || undefined}>
                  <input type="radio" name="identitas" value={value} required disabled={nameMissing} />
                  <span>
                    <strong>{label}</strong>
                    <span className={styles.optionHint}>{nameMissing ? 'Nama dari akun belum tersedia.' : description}</span>
                  </span>
                </label>
              )
            })}
          </div>
          <p className={styles.identityHint} id="petunjuk-identitas">Tanpa nama menyembunyikan namamu dari panel petugas. Pesan tetap terhubung ke akunmu di sistem. Hindari menulis identitas di isi pesan.</p>
        </fieldset>
        {accountName && (
          <dl className={styles.accountName}>
            <dt>Nama dari akun</dt>
            <dd>{accountName}</dd>
          </dl>
        )}
        <div className={styles.message}>
          <label htmlFor="pesan-aspirasi">Pesan (wajib, maksimal 2.000 karakter)</label>
          <textarea id="pesan-aspirasi" name="pesan" required maxLength={2000}
            placeholder="Tulis saran atau masukanmu" />
        </div>
        <button type="submit" className={`${site.button} ${styles.send}`}>Kirim aspirasi</button>
      </form>
    </main>
  )
}
