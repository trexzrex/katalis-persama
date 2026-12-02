import type { ReactNode } from 'react'
import { ACCOUNT_RESULT_ID, MAX_NIS, MAX_PASSWORD, MIN_NEW_PASSWORD } from '../../lib/student-auth'
import site from '../site.module.css'
import styles from './account.module.css'

type Notice = { text: string; tone?: 'error' | 'success' }
type Action = 'mulai' | 'cek' | 'masuk' | 'aktifkan' | 'keluar' | 'ubah-sandi'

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

export function PasswordField({ name, invalid, changing }: {
  name: 'password' | 'initialPassword' | 'currentPassword' | 'newPassword'
  invalid?: boolean
  changing?: boolean
}) {
  const initial = name === 'initialPassword'
  const isNew = name === 'newPassword'
  const label = {
    password: 'Kata sandi', initialPassword: 'Kata sandi awal',
    currentPassword: 'Kata sandi saat ini', newPassword: 'Kata sandi baru',
  }[name]
  const hint = isNew
    ? `${MIN_NEW_PASSWORD}–${MAX_PASSWORD} karakter. Gunakan sandi yang berbeda dari ${changing ? 'kata sandi saat ini dan NIS' : 'NIS'}.`
    : initial ? 'Sandi awal sama dengan NIS kamu.' : null
  return (
    <p className={styles.field}>
      <label htmlFor={name}>{label}</label>
      {hint && <span className={styles.hint} id={`${name}-hint`}>{hint}</span>}
      <input id={name} name={name} type="password" autoComplete={isNew ? 'new-password' : 'current-password'}
        inputMode={initial ? 'numeric' : undefined} enterKeyHint={initial || name === 'currentPassword' ? 'next' : 'done'}
        minLength={isNew ? MIN_NEW_PASSWORD : undefined} maxLength={initial ? MAX_NIS : MAX_PASSWORD}
        aria-describedby={hint ? `${name}-hint` : undefined} aria-invalid={invalid || undefined} required />
    </p>
  )
}
