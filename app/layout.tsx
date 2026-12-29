import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { portalAccess } from '../lib/student-portal'
import { ReactionMark } from './brand'
import { PortalNav } from './portal-nav'
import { StudentFeedback } from './student-feedback'
import './globals.css'
import styles from './site.module.css'

export const metadata: Metadata = {
  title: { default: 'KATALIS', template: '%s | KATALIS' },
  description: 'Kanal Terpadu Akses Lomba dan Aspirasi Siswa SMK SMAK Makassar.',
}

export const viewport: Viewport = { viewportFit: 'cover' }

export default async function RootLayout({ children }: { children: ReactNode }) {
  const access = await portalAccess()
  const canBrowse = access === 'ok' || access === 'local'
  const showAspirasi = access === 'ok'
  return (
    <html lang="id" className={styles.viewport}>
      <body className={styles.site}>
        <a className={styles.skipLink} href="#konten">Lewati ke konten</a>
        <StudentFeedback />
        <div className={styles.siteContent}>
          <header className={styles.siteHeader}>
            <div className={`${styles.container} ${styles.headerInner}`}>
              {canBrowse ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Portal navigation uses full requests to recheck the session. */}
                  <a href="/" className={styles.wordmark} aria-label="KATALIS, beranda">
                    <ReactionMark className={styles.mark} />
                    KATALIS
                  </a>
                  <PortalNav canOpenAccount={access === 'ok'} showAspirasi={showAspirasi} />
                  <a className={styles.persama} href="https://persama.my.id">PERSAMA ↗</a>
                </>
              ) : (
                <>
                  <span className={styles.wordmark}>
                    <ReactionMark className={styles.mark} />
                    KATALIS
                  </span>
                  <a className={styles.persama} href="https://persama.my.id">PERSAMA ↗</a>
                </>
              )}
            </div>
          </header>
          <div className={styles.pageContent}>
            {children}
            <footer className={styles.siteFooter}>
              <div className={`${styles.container} ${styles.footerInner}`}>
                <p><strong>KATALIS</strong> <span>· Dikelola Persama</span></p>
                <p>SMK SMAK Makassar</p>
              </div>
            </footer>
          </div>
        </div>
        {canBrowse && (
          <div className={styles.dockRow}>
            <PortalNav canOpenAccount={access === 'ok'} showAspirasi={showAspirasi} />
          </div>
        )}
      </body>
    </html>
  )
}
