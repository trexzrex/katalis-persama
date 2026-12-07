'use client'

import { useEffect, type ReactNode } from 'react'
import { useAnimationControls } from 'motion/react'
import { BlurFade } from '@/components/ui/blur-fade'

const finalState = { opacity: 1, y: 0, filter: 'none' }
const easeOut = [0.22, 1, 0.36, 1] as const

export function PublicHeroMotion({ children, heading = false, delay = 0 }: {
  children: ReactNode
  heading?: boolean
  delay?: number
}) {
  const controls = useAnimationControls()

  useEffect(() => {
    const motionAllowed = window.matchMedia('(prefers-reduced-motion: no-preference)')
    if (!motionAllowed.matches) return

    const desktop = window.matchMedia('(min-width: 64rem)').matches
    // Give the first render and the static dot pattern time to paint.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (!motionAllowed.matches) return

        const softenHeading = heading && desktop
        // Normal-size copy stays sharp and keeps contrast over the teal dots.
        controls.set(softenHeading
          ? { opacity: 0.7, y: 3, filter: 'blur(2px)' }
          : { opacity: heading ? 0.74 : 0.98 })
        void controls.start(softenHeading ? finalState : { opacity: 1 }, {
          duration: desktop ? 0.24 : 0.18,
          // Match Blur Fade's initial pause so its starting state gets painted.
          delay: 0.04 + delay,
          ease: easeOut,
        })
      })
    })

    const settle = () => {
      cancelAnimationFrame(frame)
      controls.stop()
      controls.set(finalState)
    }
    motionAllowed.addEventListener('change', settle)
    return () => {
      motionAllowed.removeEventListener('change', settle)
      cancelAnimationFrame(frame)
      controls.stop()
    }
  }, [controls, delay, heading])

  return <BlurFade initial={false} animate={controls} exit={{}}>{children}</BlurFade>
}
