'use client'

import { useEffect, useState } from 'react'
import { ProfileMenu } from '@/app/components/profile-menu'

type AppHeaderProps = {
  displayName: string
  journalTitle?: string
  networkStatus?: 'online' | 'offline'
  avatarUrl?: string | null
  dateLabel?: string
  onPreviousDate?: () => void
  onNextDate?: () => void
  canGoNextDate?: boolean
  onSettingsClick: () => void
  isDateNavigationBusy?: boolean
  isProfileMenuDisabled?: boolean
  showOutgoingRequestNotification?: boolean
  showIncomingRequestsNotification?: boolean
  onOutgoingRequestNotificationClick?: () => void
  onIncomingRequestsNotificationClick?: () => void
}

function HourglassIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6 2h12v4c0 2.4-1.2 4.5-3.1 6 1.9 1.5 3.1 3.6 3.1 6v4H6v-4c0-2.4 1.2-4.5 3.1-6C7.2 10.5 6 8.4 6 6V2Zm2 2v2c0 1.9 1.1 3.5 2.8 4.3L12 10.9l1.2-.6C14.9 9.5 16 7.9 16 6V4H8Zm4 8.6-1.2.6C9.1 14 8 15.6 8 17.5V20h8v-2.5c0-1.9-1.1-3.5-2.8-4.3l-1.2-.6Z"
      />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 1 0-14 0v5L3 18v1h18v-1l-2-2Z"
      />
    </svg>
  )
}

export function AppHeader({
  displayName,
  journalTitle,
  networkStatus = 'online',
  avatarUrl,
  dateLabel,
  onPreviousDate,
  onNextDate,
  canGoNextDate = false,
  onSettingsClick,
  isDateNavigationBusy = false,
  isProfileMenuDisabled = false,
  showOutgoingRequestNotification = false,
  showIncomingRequestsNotification = false,
  onOutgoingRequestNotificationClick,
  onIncomingRequestsNotificationClick,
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
    <header
      className={`sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-all duration-200 ${
        isScrolled ? 'ios-frosted shadow-sm' : 'bg-transparent'
      }`}
    >
      <div
        className={`px-4 pb-3 transition-all duration-200 ${
          isScrolled ? 'border-b border-neutral-200/60 bg-transparent' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto w-full max-w-screen-sm">
          <div className="flex min-h-12 items-center justify-between">
            <div className="min-w-0">
              <div className="mb-0.5 flex items-center gap-2">
                <p className="text-sm font-medium text-neutral-500">Grateful</p>
                {networkStatus === 'offline' ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                    Offline
                  </span>
                ) : null}
              </div>
              <p className="text-lg font-bold text-neutral-900">
                {journalTitle ?? (displayName ? `${displayName}'s Journal` : 'Daily Journal')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {showOutgoingRequestNotification && onOutgoingRequestNotificationClick ? (
                <button
                  type="button"
                  onClick={onOutgoingRequestNotificationClick}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-amber-600 shadow-sm ring-1 ring-amber-200 transition hover:bg-amber-50 active:scale-[0.97]"
                  aria-label="Open pending partner request"
                >
                  <HourglassIcon />
                </button>
              ) : null}

              {showIncomingRequestsNotification && onIncomingRequestsNotificationClick ? (
                <button
                  type="button"
                  onClick={onIncomingRequestsNotificationClick}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary-600 shadow-sm ring-1 ring-primary-200 transition hover:bg-primary-50 active:scale-[0.97]"
                  aria-label="Open incoming partner requests"
                >
                  <BellIcon />
                </button>
              ) : null}

              <ProfileMenu
                displayName={displayName}
                avatarUrl={avatarUrl}
                onClick={onSettingsClick}
                disabled={isProfileMenuDisabled}
              />
            </div>
          </div>

          {dateLabel && onPreviousDate && onNextDate ? (
            <div
              className={`mt-3 flex min-h-11 items-center justify-between rounded-2xl px-2 shadow-sm ring-1 ring-neutral-200 ${
                isScrolled ? 'ios-frosted-soft' : 'bg-white/90'
              }`}
            >
                <button
                  type="button"
                  onClick={onPreviousDate}
                  disabled={isDateNavigationBusy}
                  className="min-h-11 min-w-11 rounded-xl px-3 text-lg font-semibold text-neutral-700 transition hover:bg-neutral-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:text-neutral-300"
                  aria-label="Go to previous day"
                >
                &lt;
              </button>

              <div className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
                {isDateNavigationBusy ? (
                  <span
                    className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-300 border-t-primary-500"
                    aria-hidden="true"
                  />
                ) : null}
                <span key={dateLabel} className="date-label-swap">
                  {dateLabel}
                </span>
              </div>

              {isDateNavigationBusy ? (
                <div className="min-h-11 min-w-11" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  onClick={onNextDate}
                  disabled={!canGoNextDate}
                  className="min-h-11 min-w-11 rounded-xl px-3 text-lg font-semibold text-neutral-700 transition hover:bg-neutral-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:text-neutral-300"
                  aria-label="Go to next day"
                >
                  &gt;
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
