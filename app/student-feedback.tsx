'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { fieldError, postAccount } from '../lib/student-feedback'
import styles from './student-feedback.module.css'

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
function isField(target: EventTarget | null): target is Field {
  return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement
}

function values(form: HTMLFormElement) {
  const fields = new URLSearchParams()
  new FormData(form).forEach((value, name) => {
    if (typeof value === 'string') fields.append(name, value)
  })
  return fields
}

function validate(form: HTMLFormElement, submitting: boolean) {
  const fields = values(form)
  let first: Field | undefined
  const seen = new Set<string>()
  for (const field of form.elements) {
    if (!isField(field) || !field.required || field.disabled || seen.has(field.name)) continue
    seen.add(field.name)
    const id = `kesalahan-${field.name}`
    const previous = form.querySelector(`#${CSS.escape(id)}`)
    if (!submitting && !previous) continue
    const error = fieldError(field.name, fields.get(field.name) ?? '', fields)
    const group = field.type === 'radio' ? field.closest('fieldset') : null
    const controls = group?.querySelectorAll('input:enabled') ?? [field]
    for (const control of controls) {
      const descriptions = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(item => item && item !== id)
      if (error) descriptions.push(id)
      control.setAttribute('aria-invalid', String(Boolean(error)))
      if (descriptions.length) control.setAttribute('aria-describedby', descriptions.join(' '))
      else control.removeAttribute('aria-describedby')
    }
    if (!error) {
      previous?.remove()
      continue
    }
    first ??= field
    const hint = previous ?? document.createElement('span')
    hint.className = styles.error
    hint.id = id
    if (hint.textContent !== error) hint.textContent = error
    if (!previous) (group ?? field.closest('label') ?? field).after(hint)
  }
  if (submitting) first?.focus()
  return !first
}

function showFailure(form: HTMLFormElement, text: string) {
  const alert = document.createElement('p')
  alert.className = styles.error
  alert.setAttribute('role', 'alert')
  alert.dataset.failure = ''
  alert.textContent = text
  form.append(alert)
}

export function StudentFeedback() {
  const pathname = usePathname()
  const [status, setStatus] = useState('')
  useEffect(() => {
    const forms = Array.from(document.forms)
    for (const form of forms) {
      form.noValidate = true
      for (const field of form.elements) {
        if (isField(field) && field.required && !field.hasAttribute('aria-invalid')) field.setAttribute('aria-invalid', 'false')
      }
    }
    let pending: HTMLFormElement | undefined
    let timeout: number | undefined
    function reset() {
      window.clearTimeout(timeout)
      pending?.removeAttribute('aria-busy')
      pending?.querySelectorAll('[data-pending]').forEach(button => {
        button.removeAttribute('disabled')
        button.removeAttribute('data-pending')
      })
      pending = undefined
      setStatus('')
    }
    function edit(event: Event) {
      if (isField(event.target) && event.target.form) validate(event.target.form, false)
    }
    // A route can add forms after the layout effect has run.
    function invalid(event: Event) {
      if (!isField(event.target) || !event.target.form) return
      event.preventDefault()
      validate(event.target.form, true)
    }
    async function submit(event: SubmitEvent) {
      const form = event.target
      if (!(form instanceof HTMLFormElement) || event.defaultPrevented) return
      if (pending) return event.preventDefault()
      form.querySelector('[data-failure]')?.remove()
      if (!validate(form, true)) {
        event.preventDefault()
        return
      }
      if (!navigator.onLine) {
        event.preventDefault()
        return showFailure(form, 'Kamu sedang luring. Sambungkan internet lalu tekan tombol lagi.')
      }
      const url = new URL(form.action)
      const enhanced = form.method === 'post' && url.origin === location.origin && url.pathname.startsWith('/akun/tindakan/')
      if (enhanced) event.preventDefault()
      pending = form
      form.setAttribute('aria-busy', 'true')
      form.querySelectorAll('button[type="submit"]:enabled').forEach(button => {
        button.setAttribute('data-pending', '')
        button.setAttribute('disabled', '')
      })
      setStatus(form.method === 'get' ? 'Memuat…' : 'Memproses…')
      if (!enhanced) {
        timeout = window.setTimeout(reset, 20000)
        return
      }
      try {
        const result = await postAccount(url, values(form))
        if (!form.isConnected) return
        if (result.destination !== undefined) {
          location.assign(result.destination)
          timeout = window.setTimeout(reset, 20000)
          return
        }
        reset()
        showFailure(form, result.error)
      } catch {
        reset()
        showFailure(form, 'Hasil belum bisa dipastikan. Periksa koneksi dan status pengiriman sebelum mencoba lagi.')
      }
    }
    function navigate(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element && event.target.closest('a[href]')
      if (!link || !(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download') || link.origin !== location.origin) return
      if (link.getAttribute('aria-haspopup') === 'dialog' || (link.pathname === location.pathname && link.search === location.search && link.hash)) return
      if (!navigator.onLine) {
        event.preventDefault()
        setStatus('Kamu sedang luring. Sambungkan internet lalu coba lagi.')
      } else if (!pending) {
        setStatus('Memuat…')
        window.clearTimeout(timeout)
        timeout = window.setTimeout(reset, 15000)
      }
    }
    function online() {
      if (!pending) setStatus('')
    }
    function offline() {
      setStatus('Kamu sedang luring. Sambungkan internet lalu coba lagi.')
    }
    if (!navigator.onLine) offline()
    document.addEventListener('invalid', invalid, true)
    document.addEventListener('input', edit)
    document.addEventListener('submit', submit)
    document.addEventListener('click', navigate, true)
    window.addEventListener('offline', offline)
    window.addEventListener('pageshow', reset)
    window.addEventListener('online', online)
    return () => {
      document.removeEventListener('invalid', invalid, true)
      document.removeEventListener('input', edit)
      document.removeEventListener('submit', submit)
      document.removeEventListener('click', navigate, true)
      window.removeEventListener('offline', offline)
      window.removeEventListener('pageshow', reset)
      window.removeEventListener('online', online)
      for (const form of forms) form.noValidate = false
      reset()
    }
  }, [pathname])
  return <div className={styles.status} role="status">{status}</div>
}
