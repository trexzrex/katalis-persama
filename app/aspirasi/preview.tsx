import { PortalIcon } from '../portal-icons'
import Link from 'next/link'
import { MotionArt } from '../motion-art'
import site from '../site.module.css'
import styles from './preview.module.css'

import { Popup } from '../popup'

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
        <MotionArt kind="Aspirasi" />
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
        <h1 tabIndex={-1}>Kirim aspirasi</h1>
      </div>
      <form className={styles.form} method="post" action="/akun/tindakan/aspirasi">
        {failed && <p className={styles.error} role="alert">Aspirasi belum tersimpan. Coba kirim lagi.</p>}
        <fieldset className={styles.identities} aria-describedby="petunjuk-identitas">
          <legend>Tampilkan namamu ke petugas?</legend>
          <div className={styles.options}>
            {identities.map(({ value, label, description }) => {
              const nameMissing = value === 'dengan-nama' && !accountName
              return (
                <label className={styles.option} key={value} data-unavailable={nameMissing || undefined}>
                  <input type="radio" name="identitas" value={value} defaultChecked={value === 'tanpa-nama'} required disabled={nameMissing} />
                  <span>
                    <strong>{label}</strong>
                    <span className={styles.optionHint} hidden={!nameMissing}>{nameMissing ? 'Nama dari akun belum tersedia.' : description}</span>
                  </span>
                </label>
              )
            })}
          </div>
          <p className={styles.identityHint} id="petunjuk-identitas"><span>Tanpa nama: petugas tidak melihat namamu. Pesan tetap terhubung ke akunmu.</span><span>Petugas akan melihat nama resmi dari akunmu.</span></p>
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
        <Popup title="Kebijakan Privasi" className={styles.privacy} label={<><PortalIcon name="lock" /> Kebijakan Privasi ›</>}>
          <h3>Siapa yang bisa membaca?</h3><p>Hanya petugas sekolah yang ditunjuk yang bisa membaca aspirasimu.</p>
          <h3>Tanpa nama</h3><p>Petugas tidak melihat namamu. Pesan tetap terhubung ke akunmu di sistem. Hindari menulis identitas di dalam pesan.</p>
          <h3>Dengan nama</h3><p>Petugas melihat nama resmi dari daftar sekolah bersama pesanmu.</p>
          <p>Untuk hal mendesak atau sensitif, hubungi guru atau petugas sekolah langsung.</p>
        </Popup>
      </form>
    </main>
  )
}
