'use client'

import { useEffect } from 'react'

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none',
      }).then(
        (registration) => {
          console.log('Service Worker registered:', registration)
        },
        (error) => {
          console.error('Service Worker registration failed:', error)
        }
      )
    }
  }, [])

  return null
}
