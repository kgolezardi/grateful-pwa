'use client'

import { useSyncExternalStore } from 'react'

export type NetworkStatus = 'online' | 'offline'

export function useNetworkStatus() {
  const networkStatus = useSyncExternalStore<NetworkStatus>(
    (onStoreChange) => {
      if (typeof window === 'undefined') {
        return () => {}
      }

      function handleStatusChange() {
        onStoreChange()
      }

      window.addEventListener('online', handleStatusChange)
      window.addEventListener('offline', handleStatusChange)

      return () => {
        window.removeEventListener('online', handleStatusChange)
        window.removeEventListener('offline', handleStatusChange)
      }
    },
    () => (navigator.onLine ? 'online' : 'offline'),
    () => 'online'
  )

  return networkStatus
}
