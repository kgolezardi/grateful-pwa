'use client'

type OfflineBannerProps = {
  visible: boolean
}

export function OfflineBanner({ visible }: OfflineBannerProps) {
  if (!visible) {
    return null
  }

  return (
    <div className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 shadow-sm ring-1 ring-amber-200">
      You&apos;re offline. You can read recent data, but saving needs connection.
    </div>
  )
}
