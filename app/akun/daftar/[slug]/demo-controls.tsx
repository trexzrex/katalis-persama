'use client'

import { useState, useSyncExternalStore } from 'react'
import site from '../../../site.module.css'
import styles from '../../applications.module.css'

const subscribe = () => () => {}
const ready = () => true
const beforeHydration = () => false

export function DemoGroupHint() {
  const interactive = useSyncExternalStore(subscribe, ready, beforeHydration)
  return <p id="panduan-kelompok-contoh" className={styles.muted}>{interactive
    ? 'Memilih Contoh A langsung menampilkan hasil cek.'
    : 'Pilih kelompok lalu tekan Cek jadwal kelompok.'}</p>
}

export function DemoGroupSelect({ group, errorId }: { group?: string; errorId?: string }) {
  const interactive = useSyncExternalStore(subscribe, ready, beforeHydration)
  const description = [errorId, !group && 'panduan-kelompok-contoh'].filter(Boolean).join(' ')

  return (
    <>
      <label htmlFor="kelas">Kelompok kelas</label>
      <span className={styles.selectField}>
        <select id="kelas" name="kelas" defaultValue={group ?? ''} required
          aria-invalid={Boolean(errorId)} aria-describedby={description || undefined}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}>
          <option value="" disabled>Pilih kelompok kelas</option>
          <option value="X-A1">Contoh A</option>
        </select>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
      </span>
      {!interactive && !group && <button type="submit" className={`${site.button} ${styles.secondaryButton}`}>Cek jadwal kelompok</button>}
    </>
  )
}

export function DemoPhoneStep({ continueTo }: { continueTo: string }) {
  const interactive = useSyncExternalStore(subscribe, ready, beforeHydration)
  const [filled, setFilled] = useState(false)
  const [error, setError] = useState(false)
  return (
    <section className={styles.card} aria-labelledby="judul-telepon-contoh">
      <h2 id="judul-telepon-contoh">Tambah nomor telepon</h2>
      <p>Tambahkan nomor telepon untuk lanjut daftar CRYSTAL.</p>
      <div className={styles.demoPhoneField}>
        <p id="label-nomor-contoh"><strong>Nomor telepon</strong></p>
        <button className={styles.demoPhoneInput} type="button" disabled={!interactive} aria-labelledby="label-nomor-contoh nilai-nomor-contoh" aria-describedby="petunjuk-nomor-contoh"
          onClick={() => { setFilled(true); setError(false) }}>
          <span id="nilai-nomor-contoh">{filled ? '08•• •••• ••••' : 'Isi nomor contoh'}</span>
        </button>
        <p id="petunjuk-nomor-contoh" className={error ? styles.error : styles.muted} aria-live="polite">
          {error ? 'Isi nomor telepon sebelum menyimpan.' : 'Ketuk kolom untuk mengisi nomor contoh.'}
        </p>
        <button className={site.button} type="button" disabled={!interactive} onClick={() => filled ? window.location.assign(continueTo) : setError(true)}>Simpan dan lanjut</button>
      </div>
    </section>
  )
}
