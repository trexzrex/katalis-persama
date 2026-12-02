import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { demoConfig } from '../lib/demo-application'
import { studentAuthConfig } from '../lib/student-auth'
import './globals.css'
import styles from './site.module.css'

export const metadata: Metadata = {
  title: { default: 'KATALIS', template: '%s | KATALIS' },
  description: 'Kanal Terpadu Akses Lomba dan Aspirasi Siswa SMK SMAK Makassar.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className={styles.site}>
        <a className={styles.skipLink} href="#konten">Lewati ke konten</a>
        <header>
          <div className={`${styles.container} ${styles.headerInner}`}>
            <Link href="/" className={styles.wordmark} aria-label="KATALIS, beranda">
              <span className={styles.mark} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                  <path d="M7 5v14m0-7h4m0 0 6-7m-6 7 6 7" stroke="currentColor" strokeWidth="2" />
                  <circle cx="18" cy="5" r="2" fill="currentColor" />
                  <circle cx="18" cy="19" r="2" fill="currentColor" />
                </svg>
              </span>
              KATALIS
            </Link>
            <nav className={styles.headerNav} aria-label="Navigasi utama">
              <Link href="/kalender" className={styles.textLink}>Kalender Kelas</Link>
              {demoConfig() && <Link href="/demo" className={styles.textLink}>Demo pengajuan</Link>}
              {studentAuthConfig() && <a href="/akun" className={styles.textLink}>Akun siswa</a>}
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
