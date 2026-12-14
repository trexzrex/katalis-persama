import type { ReactNode } from 'react'
import Link from 'next/link'
import { ACCOUNT_RESULT_ID, MAX_NIS, MAX_PASSWORD } from '../../lib/student-auth'
import { ReactionMark } from '../brand'
import { Entrance } from '../entrance'
import { PortalIcon } from '../portal-icons'
import site from '../site.module.css'
import styles from './account.module.css'

type Notice = { text: string; tone?: 'error' | 'success' }
type Action = 'masuk' | 'keluar'

export function AccountScreen({ title, lead, notice, login, animateLoginMark, account, resultInContent, children }: {
  title: string
  lead?: string
  notice?: Notice
  login?: boolean
  animateLoginMark?: boolean
  account?: boolean
  resultInContent?: boolean
  children: ReactNode
}) {
  const content = (
    <>
      <header className={styles.heading}>
        <h1 id="judul-akun">
          {notice || resultInContent ? title : <span id={ACCOUNT_RESULT_ID} tabIndex={-1} className={styles.stepTitle}>{title}</span>}
        </h1>
        {lead && <p>{lead}</p>}
      </header>
      {notice && <p id={ACCOUNT_RESULT_ID} tabIndex={-1} className={styles.notice} data-tone={notice.tone}>{notice.text}</p>}
      {children}
    </>
  )

  if (login) {
    return (
      <main id="konten" tabIndex={-1} className={styles.login} data-login-screen data-login-accent={animateLoginMark && !notice ? '' : undefined}>
        <header className={styles.loginBrand}>
          <p className={styles.brandTag}>Portal siswa</p>
          <div className={styles.brandIdentity}>
            <ReactionMark className={styles.brandMark} loginAccent />
            <p className={styles.brandName}>KATALIS</p>
            <p className={styles.brandSchool}>SMK SMAK Makassar</p>
          </div>
          <ReactionMark className={styles.brandAccent} />
        </header>
        <div className={styles.loginSurface}>
          <div className={styles.loginCard} data-enter="">
            {!notice && <Entrance />}
            <Link className={styles.returnHome} href="/" prefetch={false}><PortalIcon name="back" />Kembali ke Beranda</Link>
            {content}
          </div>
        </div>
      </main>
    )
  }

  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${styles.account}`} data-account-home={account ? '' : undefined}>
      {content}
    </main>
  )
}

export function AccountForm({ action, label, labelledBy, secondary, children }: {
  action: Action
  label: string
  labelledBy?: string
  secondary?: boolean
  children?: ReactNode
}) {
  return (
    <form className={styles.form} method="post" action={`/akun/tindakan/${action}`} aria-labelledby={labelledBy}>
      {children}
      <button type="submit" className={`${site.button} ${styles.submit} ${secondary ? styles.secondary : ''}`}>
        {label}
      </button>
    </form>
  )
}

export function NisField() {
  return (
    <p className={styles.field}>
      <label htmlFor="nis">NIS</label>
      <input id="nis" name="nis" type="text" inputMode="numeric" pattern="[0-9]+" maxLength={MAX_NIS}
        autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required />
    </p>
  )
}

export function PasswordField() {
  return (
    <p className={styles.field}>
      <label htmlFor="password">Kata sandi</label>
      <input id="password" name="password" type="password" maxLength={MAX_PASSWORD}
        autoComplete="current-password" autoCapitalize="none" spellCheck={false} enterKeyHint="done" required />
    </p>
  )
}
