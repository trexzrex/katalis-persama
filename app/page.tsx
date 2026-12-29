import type { Metadata } from 'next'
import Image from 'next/image'
import { portalAccess, requirePortalAccess } from '../lib/student-portal'
import { PortalIcon } from './portal-icons'
import { PublicHome } from './public-home'
import { Entrance } from './entrance'
import styles from './site.module.css'

export const metadata: Metadata = { title: 'Beranda' }

const tasks = [
  { href: '/lomba', icon: 'trophy', title: 'Lihat lomba', description: 'Syarat dan batas waktu' },
  { href: '/kalender', icon: 'calendar', title: 'Cek jadwal', description: 'Jadwal lab dan agenda' },
  { href: '/aspirasi', icon: 'aspirasi', title: 'Kirim aspirasi', description: 'Saran untuk sekolah' },
  { href: '/akun', icon: 'account', title: 'Buka akun', description: 'Bukti dan izin sekolah' },
] as const

export default async function HomePage() {
  const access = await portalAccess()
  if (access === 'signed-out') return <PublicHome />

  await requirePortalAccess('/')
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main} ${styles.homeMain}`}>
      <Entrance />
      <header className={styles.hero} data-enter="">
        <p>Portal siswa SMK SMAK Makassar</p>
        <h1>Mau mulai<br />dari mana?</h1>
      </header>
      <ul className={styles.tasks} role="list">
        {tasks.map(({ href, icon, title, description }) => (
          <li key={href} data-enter="">
            <a className={styles.task} href={href} aria-labelledby={`tugas-${icon}`} aria-describedby={`ringkas-${icon}`}>
              <Image className={styles.taskIcon} src={`/beranda${icon === 'calendar' ? '/jadwal' : href}.png`} width={270} height={224} unoptimized alt="" />
              <span>
                <strong id={`tugas-${icon}`}>{title}</strong>
                <span id={`ringkas-${icon}`}>{description}</span>
              </span>
              <PortalIcon name="arrow" className={styles.arrow} />
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}
