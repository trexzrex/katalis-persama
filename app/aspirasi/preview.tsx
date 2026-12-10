'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { PortalIcon } from '../portal-icons'
import site from '../site.module.css'
import styles from './preview.module.css'

const identities = [
  { value: 'tanpa-nama', label: 'Tanpa nama', description: 'Nama tidak ditampilkan pada laporan.' },
  { value: 'dengan-nama', label: 'Dengan nama', description: 'Nama ikut terlihat oleh petugas penerima.' },
] as const

const subscribe = () => () => {}
const hydrated = () => true
const beforeHydration = () => false

export function AspirasiPreview({ showRetry, accountName }: { showRetry: boolean; accountName: string | null }) {
  const interactive = useSyncExternalStore(subscribe, hydrated, beforeHydration)
  const [identity, setIdentity] = useState<(typeof identities)[number]['value']>()
  const [message, setMessage] = useState('')
  const [error, setError] = useState<'identity' | 'message'>()
  const [retry, setRetry] = useState(false)
  const [received, setReceived] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(false)
  const firstRadio = useRef<HTMLInputElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const retryNotice = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (focusHeading.current) {
      heading.current?.focus()
      focusHeading.current = false
    }
  }, [received])

  function previewSubmission() {
    if (!identity) {
      setError('identity')
      requestAnimationFrame(() => firstRadio.current?.focus())
      return
    }
    if (!message.trim()) {
      setError('message')
      requestAnimationFrame(() => textarea.current?.focus())
      return
    }
    if (showRetry && !retry) {
      setRetry(true)
      requestAnimationFrame(() => retryNotice.current?.focus())
      return
    }
    setMessage('')
    focusHeading.current = true
    setReceived(true)
  }

  function resetPreview() {
    setIdentity(undefined)
    setError(undefined)
    setRetry(false)
    focusHeading.current = true
    setReceived(false)
  }

  if (received) {
    return (
      <main id="konten" data-aspirasi-preview tabIndex={-1} className={`${site.container} ${styles.received}`}>
        <svg aria-hidden="true" width="74" height="70" viewBox="0 0 74 70" className={styles.envelope}>
          <circle cx="36" cy="34" r="34" className={styles.envelopeHalo} />
          <path d="M14 19h43v30H14z" fill="white" stroke="currentColor" strokeWidth="2" />
          <path d="m14 19 21.5 16L57 19" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="58" cy="54" r="13" fill="currentColor" stroke="white" strokeWidth="2" />
          <path d="m51 54 5 5 9-10" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 ref={heading} tabIndex={-1}>Aspirasi diterima</h1>
        <p>Ini simulasi tampilan konfirmasi. Pesan tidak dikirim atau disimpan.</p>
        <button type="button" className={styles.another} onClick={resetPreview}>Kirim aspirasi lain</button>
      </main>
    )
  }

  return (
    <main id="konten" data-aspirasi-preview tabIndex={-1} className={`${site.container} ${styles.page}`}>
      <div className={styles.intro}>
        <h1 ref={heading} tabIndex={-1}>Kirim Aspirasi</h1>
        <p>Sampaikan saran atau masukan tentang sekolah.</p>
      </div>
      <aside className={styles.privacy} aria-labelledby="judul-penerima">
        <div className={styles.recipient}>
          <PortalIcon name="lock" />
          <div>
            <h2 id="judul-penerima">Siapa yang membaca?</h2>
            <p>Tampilan ini menyimulasikan laporan untuk petugas sekolah yang ditunjuk.</p>
            <p id="catatan-simulasi" className={styles.previewNote}>Pesan contoh tidak dikirim atau disimpan.</p>
          </div>
        </div>
        <p className={styles.direct}>Untuk laporan mendesak atau sensitif, hubungi guru atau petugas sekolah secara langsung.</p>
      </aside>
      <div className={styles.form}>
        <fieldset className={styles.identities} aria-describedby={error === 'identity' ? 'galat-identitas petunjuk-identitas' : 'petunjuk-identitas'}>
          <legend>Bagaimana nama ditampilkan?</legend>
          <div className={styles.options}>
            {identities.map(({ value, label, description }, index) => {
              const nameMissing = value === 'dengan-nama' && !accountName
              const hintId = `petunjuk-${value}`
              return (
                <label className={styles.option} key={value} data-unavailable={nameMissing || undefined}>
                  <input type="radio" name="identitas" value={value} checked={identity === value} required disabled={!interactive || nameMissing}
                    ref={index === 0 ? firstRadio : undefined} aria-labelledby={`judul-${value}`}
                    aria-describedby={error === 'identity' && !nameMissing ? `galat-identitas ${hintId}` : hintId}
                    onChange={() => { setIdentity(value); if (error === 'identity') setError(undefined) }} />
                  <span>
                    <strong id={`judul-${value}`}>{label}</strong>
                    <span className={styles.optionHint} id={hintId}>{nameMissing ? 'Nama belum tercatat di akun ini.' : description}</span>
                  </span>
                </label>
              )
            })}
          </div>
          {error === 'identity' && <p className={styles.error} id="galat-identitas">{accountName ? 'Pilih Tanpa nama atau Dengan nama.' : 'Pilih Tanpa nama untuk melanjutkan.'}</p>}
          <p className={styles.identityHint} id="petunjuk-identitas">Tetap perlu masuk. Tanpa nama tidak menjamin anonim penuh.</p>
        </fieldset>
        {identity === 'dengan-nama' && accountName && (
          <dl className={styles.accountName}>
            <dt>Nama dari akun</dt>
            <dd>{accountName}</dd>
          </dl>
        )}
        <div className={styles.message}>
          <label htmlFor="pesan-aspirasi">Pesan (wajib)</label>
          <textarea id="pesan-aspirasi" ref={textarea} value={message} required readOnly={!interactive}
            aria-invalid={error === 'message' || undefined}
            aria-describedby={error === 'message' ? 'galat-pesan catatan-simulasi' : 'catatan-simulasi'}
            placeholder="Tulis saran atau masukanmu"
            onChange={(event) => {
              setMessage(event.target.value)
              if (error === 'message' && event.target.value.trim()) setError(undefined)
            }} />
          {error === 'message' && <p className={styles.error} id="galat-pesan">Tulis pesan sebelum mengirim.</p>}
        </div>
        {retry && (
          <div className={styles.retry} ref={retryNotice} tabIndex={-1}>
            <p><strong>Aspirasi belum tersimpan</strong></p>
            <p>Pesan masih ada di formulir. Coba kirim lagi.</p>
          </div>
        )}
        {/* No form action: this button changes only the visual state. */}
        <button type="button" className={`${site.button} ${styles.send}`} disabled={!interactive} onClick={previewSubmission}>
          {retry ? 'Coba kirim lagi' : 'Kirim aspirasi'}
        </button>
        <noscript><p>Aktifkan JavaScript untuk mencoba interaksi simulasi.</p></noscript>
      </div>
    </main>
  )
}
