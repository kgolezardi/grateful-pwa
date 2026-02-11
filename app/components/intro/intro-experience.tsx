'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { InstallGuideScreen } from '@/app/components/intro/install-guide-screen'
import { IntroSlides } from '@/app/components/intro/intro-slides'
import { ProgressDots } from '@/app/components/intro/progress-dots'
import { isRunningStandalone } from '@/app/lib/is-standalone'

export type IntroSlideId = 0 | 1 | 2 | 3 | 4 | 5

type IntroStage = 'checking' | 'install' | 'slides'

const LAST_SLIDE: IntroSlideId = 5
const ANIMATION_MS = 500

function toSlideId(value: number): IntroSlideId {
  return Math.max(0, Math.min(5, value)) as IntroSlideId
}

export function IntroExperience() {
  const router = useRouter()
  const touchStartYRef = useRef<number | null>(null)
  const touchStartTimeRef = useRef<number>(0)
  const wheelBlockedRef = useRef(false)

  const [stage, setStage] = useState<IntroStage>('checking')
  const [activeSlide, setActiveSlide] = useState<IntroSlideId>(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const activeDot = activeSlide

  const dotsTone = useMemo<'light' | 'dark'>(() => {
    return activeSlide === 0 ? 'light' : 'dark'
  }, [activeSlide])

  const loginTone = dotsTone

  useEffect(() => {
    const nextStage = isRunningStandalone() ? 'slides' : 'install'
    const timeoutId = window.setTimeout(() => {
      setStage(nextStage)
    }, 0)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [])

  const lockTransition = useCallback((duration = ANIMATION_MS) => {
    setIsTransitioning(true)
    window.setTimeout(() => {
      setIsTransitioning(false)
    }, duration)
  }, [])

  const goToLogin = useCallback((source: 'intro-cta' | 'intro-end') => {
    router.push(`/login?src=${source}`)
  }, [router])

  const goNext = useCallback(() => {
    if (stage !== 'slides' || isTransitioning) {
      return
    }

    if (activeSlide === LAST_SLIDE) {
      return
    }

    lockTransition()
    setActiveSlide((prev) => toSlideId(prev + 1))
  }, [activeSlide, isTransitioning, lockTransition, stage])

  const goPrev = useCallback(() => {
    if (stage !== 'slides' || isTransitioning || activeSlide === 0) {
      return
    }

    lockTransition()
    setActiveSlide((prev) => toSlideId(prev - 1))
  }, [activeSlide, isTransitioning, lockTransition, stage])

  useEffect(() => {
    if (stage !== 'slides') {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        event.preventDefault()
        goPrev()
      }

      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        event.preventDefault()
        goNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [goNext, goPrev, stage])

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (stage !== 'slides') {
      return
    }

    const point = event.changedTouches[0]
    touchStartYRef.current = point.clientY
    touchStartTimeRef.current = performance.now()
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (stage !== 'slides' || touchStartYRef.current === null) {
      return
    }

    const point = event.changedTouches[0]
    const deltaY = point.clientY - touchStartYRef.current
    const elapsedMs = Math.max(performance.now() - touchStartTimeRef.current, 1)
    const velocity = Math.abs(deltaY / elapsedMs)

    touchStartYRef.current = null

    const passedDistance = Math.abs(deltaY) > 56
    const passedVelocity = velocity > 0.35

    if (!passedDistance && !passedVelocity) {
      return
    }

    if (deltaY < 0) {
      goNext()
      return
    }

    goPrev()
  }

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    if (stage !== 'slides' || isTransitioning || wheelBlockedRef.current) {
      return
    }

    if (Math.abs(event.deltaY) < 16) {
      return
    }

    wheelBlockedRef.current = true
    window.setTimeout(() => {
      wheelBlockedRef.current = false
    }, 320)

    if (event.deltaY > 0) {
      goNext()
      return
    }

    goPrev()
  }

  if (stage === 'checking') {
    return <main className="min-h-screen" aria-busy="true" />
  }

  if (stage === 'install') {
    return <InstallGuideScreen onSkip={() => setStage('slides')} />
  }

  return (
    <main
      className="intro-root relative min-h-screen overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      aria-label="Intro slides"
    >
      <button
        type="button"
        onClick={() => goToLogin('intro-cta')}
        className={`fixed right-4 top-[calc(env(safe-area-inset-top)+12px)] z-50 rounded-full px-4 py-2 text-sm font-semibold backdrop-blur-md transition ${
          loginTone === 'light'
            ? 'bg-white/20 text-white ring-1 ring-white/55 hover:bg-white/30'
            : 'bg-white/70 text-neutral-900 ring-1 ring-neutral-900/15 hover:bg-white/85'
        }`}
        aria-label="Go to login"
      >
        Login
      </button>

      <ProgressDots activeDot={activeDot} tone={dotsTone} />
      <IntroSlides activeSlide={activeSlide} onComplete={() => goToLogin('intro-end')} />
    </main>
  )
}
