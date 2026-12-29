'use client'

import { useRef, type ReactNode } from 'react'
import { MotionArt } from './motion-art'

export function Popup({ label, title, children, className, fallback, description }: {
  label: ReactNode; title: string; children: ReactNode; className?: string; fallback?: string; description?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    {fallback ? <a className={className} href={fallback} aria-label={description} aria-haspopup="dialog" onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.current?.showModal) return
      event.preventDefault()
      dialog.current.showModal()
    }}>{label}</a> : <button type="button" className={className} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{label}</button>}
    <dialog className="popup" ref={dialog} aria-label={title} onClick={event => {
      if (event.target === event.currentTarget) dialog.current?.close()
    }}>
      <div>{fallback && <MotionArt kind="Tanggal" date={title} />}<h2>{title}</h2>{children}<button type="button" onClick={() => dialog.current?.close()}>Tutup</button></div>
    </dialog>
  </>
}
