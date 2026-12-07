import type { Metadata } from 'next'
import { portalAccess, requirePortalAccess } from '../lib/student-portal'
import { PortalIcon } from './portal-icons'
import { PublicHome } from './public-home'
import styles from './site.module.css'

export const metadata: Metadata = { title: 'Beranda' }

const tasks = [
  { href: '/lomba', icon: 'trophy', title: 'Lihat Lomba', description: 'Lihat lomba dan tenggat pendaftaran.' },
  { href: '/kalender', icon: 'calendar', title: 'Cek Jadwal', description: 'Buka blok kelas dan agenda sekolah.' },
] as const

export default async function HomePage() {
  const access = await portalAccess()
  if (access === 'signed-out') return <PublicHome />

  await requirePortalAccess('/')
  const canOpenAccount = access === 'ok'
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main} ${styles.homeMain}`}>
      <header className={styles.hero}>
        <h1>Cari lomba.<br /> Cek jadwal kelas.</h1>
        <p>Portal siswa SMK SMAK Makassar</p>
      </header>
      <ul className={styles.tasks} role="list">
        {tasks.map(({ href, icon, title, description }) => (
          <li key={href}>
            <a className={styles.task} href={href} aria-labelledby={`tugas-${icon}`} aria-describedby={`ringkas-${icon}`}>
              <span className={styles.taskIcon}><PortalIcon name={icon} /></span>
              <span>
                <strong id={`tugas-${icon}`}>{title}</strong>
                <span id={`ringkas-${icon}`}>{description}</span>
              </span>
              <PortalIcon name="arrow" className={styles.arrow} />
            </a>
          </li>
        ))}
      </ul>
      {canOpenAccount && (
        <div className={styles.homeAccount}>
          <a className={styles.textLink} href="/akun">
            <PortalIcon name="arrow" className={styles.arrow} />
            Buka Akun
          </a>
          <p>Lihat bukti dan keputusan pengajuanmu.</p>
        </div>
      )}
    </main>
  )
}
