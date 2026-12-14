'use client'

import { useEffect } from 'react'

export function Entrance() {
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    let cancelled = false
    let cleanup: (() => void) | undefined
    const start = performance.now()
    void import('gsap').then(({ gsap }) => {
      if (cancelled || performance.now() - start > 650) return
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const items = document.querySelectorAll('#konten [data-enter]')
        if (items.length) gsap.from(items, { y: 10, opacity: 0.72, duration: 0.38, stagger: 0.055, ease: 'power2.out', clearProps: 'opacity,transform' })
      })
      cleanup = () => media.revert()
    }).catch(() => {})
    return () => { cancelled = true; cleanup?.() }
  }, [])
  return null
}
