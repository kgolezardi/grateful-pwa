'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ProfileMenu } from '@/app/components/profile-menu'

type AppHeaderProps = {
  displayName: string
  avatarUrl?: string | null
  dateLabel?: string
  onPreviousDate?: () => void
  onNextDate?: () => void
  canGoNextDate?: boolean
  onSettingsClick?: () => void
  settingsDisabled?: boolean
  isBusy?: boolean
  backHref?: string
  backLabel?: string
}

export function AppHeader({
  displayName,
  avatarUrl,
  dateLabel,
  onPreviousDate,
  onNextDate,
  canGoNextDate = false,
  onSettingsClick,
  settingsDisabled = false,
  isBusy = false,
  backHref,
  backLabel = 'Back',
}: AppHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 8)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
      <div
        className={`px-4 pb-3 transition-all duration-200 ${
          isScrolled
            ? 'border-b border-neutral-200/70 bg-neutral-50/90 shadow-sm backdrop-blur-md'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto w-full max-w-screen-sm">
          <div className="flex min-h-12 items-center justify-between">
            <div className="min-w-0">
              <div className="mb-0.5 flex items-center gap-2">
                {backHref && (
                  <Link
                    href={backHref}
                    className="btn-secondary inline-flex min-h-9 items-center px-2.5 text-xs"
                  >
                    &lt; {backLabel}
                  </Link>
                )}
                <p className="text-sm font-medium text-neutral-500">Grateful</p>
              </div>
              <p className="text-lg font-bold text-neutral-900">
                {displayName ? `${displayName}'s Journal` : 'Daily Journal'}
              </p>
            </div>

            <ProfileMenu
              displayName={displayName}
              avatarUrl={avatarUrl}
              onSettingsClick={onSettingsClick}
              settingsDisabled={settingsDisabled}
              disabled={isBusy}
            />
          </div>

          {dateLabel && onPreviousDate && onNextDate && (
            <div className="mt-3 flex min-h-11 items-center justify-between rounded-2xl bg-white/90 px-2 shadow-sm ring-1 ring-neutral-200">
              <button
                type="button"
                onClick={onPreviousDate}
                disabled={isBusy}
                className="min-h-11 min-w-11 rounded-xl px-3 text-lg font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300"
                aria-label="Go to previous day"
              >
                &lt;
              </button>

              <div className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
                {isBusy && (
                  <span
                    className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-primary-500"
                    aria-hidden="true"
                  />
                )}
                <span>{dateLabel}</span>
              </div>

              {isBusy ? (
                <div className="min-h-11 min-w-11" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  onClick={onNextDate}
                  disabled={!canGoNextDate}
                  className="min-h-11 min-w-11 rounded-xl px-3 text-lg font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300"
                  aria-label="Go to next day"
                >
                  &gt;
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
