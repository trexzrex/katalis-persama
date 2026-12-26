import type { Metadata } from 'next'
import Image from 'next/image'
import { portalAccess, requirePortalAccess } from '../lib/student-portal'
import { PortalIcon } from './portal-icons'
import { PublicHome } from './public-home'
import { Entrance } from './entrance'
import styles from './site.module.css'

export const metadata: Metadata = { title: 'Beranda' }

const tasks = [
  { href: '/lomba', icon: 'trophy', title: 'Lihat Lomba', description: 'Lihat lomba dan tenggat pendaftaran.' },
  { href: '/kalender', icon: 'calendar', title: 'Cek Jadwal', description: 'Buka blok kelas dan agenda sekolah.' },
  { href: '/aspirasi', icon: 'aspirasi', title: 'Kirim Aspirasi', description: 'Sampaikan masukan dengan atau tanpa nama.' },
  { href: '/akun', icon: 'account', title: 'Buka Akun', description: 'Lihat bukti dan keputusan pengajuanmu.' },
] as const

export default async function HomePage() {
  const access = await portalAccess()
  if (access === 'signed-out') return <PublicHome />

  await requirePortalAccess('/')
  return (
    <main id="konten" tabIndex={-1} className={`${styles.container} ${styles.main} ${styles.homeMain}`}>
      <Entrance />
      <header className={styles.hero} data-enter="">
        <h1>Cari lomba.<br /> Cek jadwal kelas.</h1>
        <p>Portal siswa SMK SMAK Makassar</p>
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
