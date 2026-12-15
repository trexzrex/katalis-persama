'use client'

import { useTransition } from 'react'
import styles from './site.module.css'

export default function ErrorPage({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition()
  return (
    <main id="konten" className={styles.main}>
      <h1>Halaman belum bisa dimuat</h1>
      <p>Periksa koneksi internetmu lalu coba lagi.</p>
      <button type="button" className={styles.button} disabled={pending} onClick={() => startTransition(retry)}>
        {pending ? 'Memuat…' : 'Coba lagi'}
      </button>
    </main>
  )
}
