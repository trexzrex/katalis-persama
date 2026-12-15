'use client'

import { useEffect, useState } from 'react'
import styles from './public-landing.module.css'

export function PublicHeroMotion() {
  useEffect(() => {
    const root = document.querySelector('[data-public-home]')
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    let cleanup: (() => void) | undefined
    const start = performance.now()
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const select = gsap.utils.selector(root)
        if (performance.now() - start < 650 && !window.scrollY) {
          gsap.from(select('[data-intro]'), { yPercent: 22, opacity: 0.65, duration: 0.7, stagger: 0.09, ease: 'power3.out', clearProps: 'transform,opacity' })
        }
        const scene = root.querySelector('[data-scene]')
        if (!scene?.parentElement) return
        gsap.timeline({ scrollTrigger: { trigger: scene.parentElement, start: 'top top', end: 'bottom top', scrub: 0.5 } })
          .fromTo(scene, { scale: 0.8 }, { scale: 1, duration: 0.55, ease: 'power1.out' })
          .to(scene, { opacity: 0.2, yPercent: 10, duration: 0.45, ease: 'none' })
        const cards = select('[data-service]')
        gsap.from(cards, { y: 40, stagger: 0.11, duration: 0.7, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: cards[0], start: 'top 94%', once: true } })
        gsap.from(select('[data-word]'), { opacity: 0.1, stagger: 0.3, ease: 'none', scrollTrigger: {
          trigger: root.querySelector('#cara-kerja'), start: 'top bottom', end: 'top 72%', scrub: true,
        } })
      })
      cleanup = () => media.revert()
    }).catch(() => { /* The server-rendered page is usable without animation. */ })
    return () => { cancelled = true; cleanup?.() }
  }, [])
  return null
}

export function Marquee() {
  const [paused, setPaused] = useState(false)
  return (
    <div className={styles.ribbon}>
      <div aria-hidden="true" className={styles.track} style={{ animationPlayState: paused ? 'paused' : 'running' }}>
        {[0, 1].map(copy => <div key={copy}>
          {['Lomba', 'Kalender kelas', 'Aspirasi siswa', 'Pengajuan sekolah', 'SMK SMAK Makassar', 'KATALIS'].map(label => <span key={label}>{label}</span>)}
        </div>)}
      </div>
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Lanjutkan teks berjalan' : 'Jeda teks berjalan'}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={paused ? 'M3 1L15 8 3 15Z' : 'M3 2H6V14H3ZM10 2H13V14H10Z'} /></svg>
      </button>
    </div>
  )
}
