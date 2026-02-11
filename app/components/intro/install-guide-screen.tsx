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
                    d="M12 16.75a.75.75 0 0 1-.75-.75V5.56L9.53 7.28a.75.75 0 1 1-1.06-1.06l3-3a.75.75 0 0 1 1.06 0l3 3a.75.75 0 1 1-1.06 1.06l-1.72-1.72V16a.75.75 0 0 1-.75.75Z"
                  />
                  <path
                    fill="currentColor"
                    d="M7.5 9.75a.75.75 0 0 0-.75.75V18c0 .414.336.75.75.75h9a.75.75 0 0 0 .75-.75v-7.5a.75.75 0 0 0-.75-.75h-2.25a.75.75 0 0 1 0-1.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25h-9A2.25 2.25 0 0 1 5.25 18v-7.5A2.25 2.25 0 0 1 7.5 8.25h2.25a.75.75 0 0 1 0 1.5H7.5Z"
                  />
                </svg>
                Share in{' '}
                <svg
                  viewBox="0 0 24 24"
                  className="mx-1 inline h-4 w-4 -translate-y-0.5"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" fill="#0EA5E9" />
                  <circle cx="12" cy="12" r="7.5" fill="#E0F2FE" />
                  <path fill="#EF4444" d="M12.9 7.8l3.5-1.4-1.4 3.5-2.3 2.3-.8-.8 1-3.6Z" />
                  <path fill="#1D4ED8" d="M11.1 16.2l-3.5 1.4 1.4-3.5 2.3-2.3.8.8-1 3.6Z" />
                  <circle cx="12" cy="12" r="1.2" fill="#0F172A" />
                </svg>
                Safari.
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
