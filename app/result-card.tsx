import Link from 'next/link'
import { MotionArt } from './motion-art'
import { PortalIcon } from './portal-icons'
import styles from './result-card.module.css'

export function ResultCard({ kind, title, children, href, action, maskedPhone }: {
  maskedPhone?: string
  kind: 'Simpan' | 'Hapus' | 'Sandi' | 'Aspirasi'; title: string; children: string; href: string; action: string
}) {
  const sent = kind === 'Aspirasi'
  return <main id="konten" tabIndex={-1} className={styles.result} data-aspirasi-preview={sent || undefined}>
    {sent && <h1 className={styles.mobile}>{title}</h1>}
    <div className={styles.card} data-enter="">
      <MotionArt kind={kind} maskedPhone={maskedPhone} />
      {sent ? <><h1 className={styles.desktop}>{title}</h1><h2 className={styles.mobile}>Pesanmu sudah disimpan</h2></> : <h1>{title}</h1>}
      <p>{sent && <span className={styles.desktop}>Pesanmu sudah tersimpan. Petugas sekolah akan membacanya. Tidak perlu mengirim ulang.</span>}<span className={sent ? styles.mobile : undefined}>{children}</span></p>
      <a href={href}>{action}<PortalIcon name="arrow" /></a>
    </div>
    {sent && <Link className={styles.mobile} href="/" prefetch={false}>Kembali ke Beranda</Link>}
  </main>
}
