import type { ReactNode } from 'react'
import { ACCOUNT_RESULT_ID, MAX_NIS } from '../../lib/student-auth'
import site from '../site.module.css'
import styles from './account.module.css'

type Notice = { text: string; tone?: 'error' | 'success' }
type Action = 'masuk' | 'keluar'

export function AccountScreen({ title, lead, notice, children }: {
  title: string
  lead: string
  notice?: Notice
  children: ReactNode
}) {
  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${styles.account}`}>
      <header className={styles.heading}>
        <h1 id="judul-akun">
          {notice ? title : <span id={ACCOUNT_RESULT_ID} tabIndex={-1} className={styles.stepTitle}>{title}</span>}
        </h1>
        <p>{lead}</p>
      </header>
      {notice && <p id={ACCOUNT_RESULT_ID} tabIndex={-1} className={styles.notice} data-tone={notice.tone}>{notice.text}</p>}
      {children}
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
      <label htmlFor="nis">NIS <span>(Nomor Induk Siswa)</span></label>
      <input id="nis" name="nis" type="text" inputMode="numeric" pattern="[0-9]+" maxLength={MAX_NIS}
        autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required />
    </p>
  )
}

export function PasswordField() {
  return (
    <p className={styles.field}>
      <label htmlFor="password">Kata sandi</label>
      <input id="password" name="password" type="password" inputMode="numeric" pattern="[0-9]+"
        maxLength={MAX_NIS} autoComplete="current-password" enterKeyHint="done" required />
    </p>
  )
}
