'use client'

import { Fragment, useMemo } from 'react'

type InstallGuideScreenProps = {
  onSkip: () => void
}

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return 'other'
  }

  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(ua)) {
    return 'ios'
  }

  if (/android/.test(ua)) {
    return 'android'
  }

  return 'other'
}

export function InstallGuideScreen({ onSkip }: InstallGuideScreenProps) {
  const platform = useMemo(() => detectPlatform(), [])

  const steps =
    platform === 'ios'
      ? [
          {
            icon: '1',
            toneClass: 'bg-emerald-100 text-emerald-700',
            content: (
              <Fragment>
                Tap{' '}
                <svg
                  viewBox="0 0 24 24"
                  className="mx-1 inline h-4 w-4 -translate-y-0.5 text-neutral-700"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M12 3.75a.75.75 0 0 1 .75.75v8.19l2.22-2.22a.75.75 0 1 1 1.06 1.06l-3.5 3.5a.75.75 0 0 1-1.06 0l-3.5-3.5a.75.75 0 1 1 1.06-1.06l2.22 2.22V4.5a.75.75 0 0 1 .75-.75Z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.25 13.5a.75.75 0 0 1 .75.75V18a.75.75 0 0 0 .75.75h10.5A.75.75 0 0 0 18 18v-3.75a.75.75 0 0 1 1.5 0V18a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 18v-3.75a.75.75 0 0 1 .75-.75Z"
                  />
                </svg>
                Share in Safari.
              </Fragment>
            ),
          },
          { icon: '2', toneClass: 'bg-sky-100 text-sky-700', content: 'Choose “Add to Home Screen.”' },
          {
            icon: '3',
            toneClass: 'bg-amber-100 text-amber-700',
            content: 'Tap “Add” to open Grateful like an app.',
          },
        ]
      : platform === 'android'
        ? [
            { icon: '1', toneClass: 'bg-emerald-100 text-emerald-700', content: 'Open browser menu (three dots).' },
            { icon: '2', toneClass: 'bg-sky-100 text-sky-700', content: 'Tap “Install app” or “Add to Home screen.”' },
            {
              icon: '3',
              toneClass: 'bg-amber-100 text-amber-700',
              content: 'Confirm install, then launch Grateful from home screen.',
            },
          ]
        : [
            { icon: '1', toneClass: 'bg-emerald-100 text-emerald-700', content: 'Open your browser menu.' },
            { icon: '2', toneClass: 'bg-sky-100 text-sky-700', content: 'Choose “Install app” or “Add to Home screen.”' },
            {
              icon: '3',
              toneClass: 'bg-amber-100 text-amber-700',
              content: 'Launch Grateful from your home screen for the best experience.',
            },
          ]

  return (
    <main className="intro-install-screen relative flex min-h-screen w-full flex-col overflow-hidden px-6 pb-8 pt-16 text-neutral-900">
      <div className="intro-install-glow pointer-events-none" aria-hidden="true" />

      <header className="relative z-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">Best Experience</p>
        <h1 className="mt-3 text-4xl font-bold leading-tight">Install Grateful as an app</h1>
        <p className="mt-4 max-w-sm text-base leading-relaxed text-neutral-700">
          A home-screen install gives smoother gestures, native-like fullscreen, and better offline behavior.
        </p>
      </header>

      <section className="relative z-10 mt-10 rounded-2xl bg-white/88 p-4 shadow-sm ring-1 ring-neutral-200">
        <div>
          {steps.map((step, index) => (
            <div key={step.icon}>
              <div className="flex items-center gap-4 rounded-xl px-1 py-3">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${step.toneClass}`}>
                  {step.icon}
                </div>
                <p className="text-sm text-neutral-700">{step.content}</p>
              </div>
              {index < steps.length - 1 ? <div className="h-px bg-neutral-200/90" aria-hidden="true" /> : null}
            </div>
          ))}
        </div>
      </section>

      <div className="relative z-10 mt-4">
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex items-center text-sm font-semibold text-neutral-700 transition hover:text-neutral-900"
        >
          Skip for now <span aria-hidden="true" className="ml-1">{'>'}</span>
        </button>
      </div>
    </main>
  )
}
