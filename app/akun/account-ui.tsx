import type { ReactNode } from 'react'
import Link from 'next/link'
import { ACCOUNT_RESULT_ID, MAX_NIS, MAX_PASSWORD } from '../../lib/student-auth'
import { Password } from './password'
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
        {account && <span className="avatar" aria-hidden="true">{title.replace(/^Halo, /, '').split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase()}</span>}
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
        <div className="login-art" aria-hidden="true" />
        <div className={styles.loginSurface}>
          <div className={styles.loginCard} data-enter="">
            {!notice && <Entrance />}
            {content}
          </div>
          <Link className={styles.returnHome} href="/" prefetch={false}><PortalIcon name="back" />Kembali ke Beranda</Link>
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
      <input id="nis" name="nis" type="text" placeholder="Masukkan NIS" inputMode="numeric" pattern="[0-9]+" maxLength={MAX_NIS}
        autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required />
    </p>
  )
}

export function PasswordField() {
  return (
    <p className={styles.field}>
      <label htmlFor="password">Kata sandi</label>
      <Password max={MAX_PASSWORD} />
    </p>
  )
}
