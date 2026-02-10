'use client'

import { useEffect } from 'react'

type ToastVariant = 'error' | 'success' | 'info'

type ToastProps = {
  message: string
  variant?: ToastVariant
  onDismiss: () => void
}

const VARIANT_STYLES: Record<ToastVariant, string> = {
  error: 'bg-red-50 text-red-700 ring-red-200',
  success: 'bg-primary-50 text-primary-700 ring-primary-200',
  info: 'bg-neutral-50 text-neutral-700 ring-neutral-200',
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        fill="currentColor"
        d="m18.3 7.1-1.4-1.4L12 10.6 7.1 5.7 5.7 7.1l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9 4.9-4.9Z"
      />
    </svg>
  )
}

export function Toast({ message, variant = 'info', onDismiss }: ToastProps) {
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      onDismiss()
    }, 4000)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [message, onDismiss])

  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[95] w-[min(92vw,420px)] -translate-x-1/2">
      <div
        className={`pointer-events-auto flex items-start gap-2 rounded-xl px-3 py-2 text-sm ring-1 shadow-sm ${VARIANT_STYLES[variant]}`}
        role={variant === 'error' ? 'alert' : 'status'}
        aria-live={variant === 'error' ? 'assertive' : 'polite'}
      >
        <p className="min-w-0 flex-1">{message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition hover:bg-black/5"
          aria-label="Dismiss message"
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  )
}
