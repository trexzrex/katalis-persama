'use client'

import { usePathname } from 'next/navigation'
import { PortalIcon } from './portal-icons'
import styles from './site.module.css'

const links = [
  { href: '/', label: 'Beranda', icon: 'home' },
  { href: '/lomba', label: 'Lomba', icon: 'trophy' },
  { href: '/kalender', label: 'Kalender', icon: 'calendar' },
  { href: '/akun', label: 'Akun', icon: 'account' },
] as const

// Next renders usePathname into initial HTML. Native anchors also work without hydration.
export function PortalNav({ canOpenAccount }: { canOpenAccount: boolean }) {
  const pathname = usePathname()
  return (
    <nav className={styles.headerNav} aria-label="Navigasi utama">
      <ul className={styles.navList} role="list">
        {links.map(({ href, label, icon }) => {
          if (href === '/akun' && !canOpenAccount) return null
          const exactPage = pathname === href
          const activeSection = href !== '/' && pathname?.startsWith(`${href}/`)
          return (
            <li key={href}>
              <a className={styles.navLink} href={href} aria-current={exactPage ? 'page' : activeSection ? 'location' : undefined}
                data-active={exactPage || activeSection ? 'true' : undefined}>
                <PortalIcon name={icon} className={styles.navIcon} />
                {label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
