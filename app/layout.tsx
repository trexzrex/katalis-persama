import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { portalAccess } from '../lib/student-portal'
import './globals.css'
import styles from './site.module.css'

export const metadata: Metadata = {
  title: { default: 'KATALIS', template: '%s | KATALIS' },
  description: 'Kanal Terpadu Akses Lomba dan Aspirasi Siswa SMK SMAK Makassar.',
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const access = await portalAccess()
  const canBrowse = access === 'ok' || access === 'local'
  return (
    <html lang="id">
      <body className={styles.site}>
        <a className={styles.skipLink} href="#konten">Lewati ke konten</a>
        <header>
          <div className={`${styles.container} ${styles.headerInner}`}>
            <a href={canBrowse ? '/' : '/akun'} className={styles.wordmark} aria-label={canBrowse ? 'KATALIS, beranda' : 'KATALIS, masuk'}>
              <span className={styles.mark} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                  <path d="M7 5v14m0-7h4m0 0 6-7m-6 7 6 7" stroke="currentColor" strokeWidth="2" />
                  <circle cx="18" cy="5" r="2" fill="currentColor" />
                  <circle cx="18" cy="19" r="2" fill="currentColor" />
                </svg>
              </span>
              KATALIS
            </a>
            <nav className={styles.headerNav} aria-label="Navigasi utama">
              {canBrowse && <a href="/kalender" className={styles.textLink}>Kalender Kelas</a>}
              {access === 'ok' && <a href="/akun" className={styles.textLink}>Akun siswa</a>}
              <span className={styles.school}>SMK SMAK Makassar</span>
            </nav>
          </div>
        </header>
        {children}
        <footer>
          <div className={`${styles.container} ${styles.footerInner}`}>
            <p><strong>KATALIS</strong> <span>· Dikelola Persama</span></p>
            <p>SMK SMAK Makassar</p>
          </div>
        </footer>
      </body>
    </html>
  )
}
