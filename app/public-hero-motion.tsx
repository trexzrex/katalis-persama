'use client'

import { useEffect, type ReactNode } from 'react'
import { useAnimationControls } from 'motion/react'
import { BlurFade } from '@/components/ui/blur-fade'

const finalState = { opacity: 1, y: 0, filter: 'none' }
const easeOut = [0.22, 1, 0.36, 1] as const

export function PublicHeroMotion({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const controls = useAnimationControls()

  useEffect(() => {
    const motionAllowed = window.matchMedia('(prefers-reduced-motion: no-preference)')
    if (!motionAllowed.matches) return

    const desktop = window.matchMedia('(min-width: 64rem)').matches
    // Keep the server-rendered text readable even during the entrance.
    controls.set(desktop
      ? { opacity: 0.8, y: 3, filter: 'blur(2px)' }
      : { opacity: 0.88 })
    void controls.start(desktop ? finalState : { opacity: 1 }, {
      duration: desktop ? 0.24 : 0.18,
      delay,
      ease: easeOut,
    })

    const settle = () => {
      controls.stop()
      controls.set(finalState)
    }
    motionAllowed.addEventListener('change', settle)
    return () => {
      motionAllowed.removeEventListener('change', settle)
      controls.stop()
    }
  }, [controls, delay])

  return <BlurFade initial={false} animate={controls} exit={{}}>{children}</BlurFade>
}
