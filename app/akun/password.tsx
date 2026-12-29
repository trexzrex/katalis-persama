'use client'

import { useState } from 'react'

export function Password({ max }: { max: number }) {
  const [visible, show] = useState(false)
  return <span className="password-control">
    <input id="password" name="password" type={visible ? 'text' : 'password'} maxLength={max} placeholder="Masukkan kata sandi"
      autoComplete="current-password" autoCapitalize="none" spellCheck={false} enterKeyHint="done" required />
    <button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'} onClick={() => show(!visible)}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible && <path d="M3 3L21 21"/>}
      </svg>
    </button>
  </span>
}
