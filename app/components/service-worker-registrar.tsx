'use client'

import { useEffect } from 'react'

type SwMessageRequest =
  | { type: 'GET_VERSION' }
  | { type: 'SKIP_WAITING' }

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      return
    }

    if (process.env.NODE_ENV !== 'production') {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => {
          void registration.unregister()
        })
      })
      return
    }

    async function postMessageToWorker(message: SwMessageRequest) {
      const registration = await navigator.serviceWorker.getRegistration('/')
      if (!registration?.active) {
        return
      }

      registration.active.postMessage(message)
    }

    function handleControllerChange() {
      window.dispatchEvent(new CustomEvent('grateful:sw-controller-updated'))
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)

    void navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    }).then(
      (registration) => {
        registration.onupdatefound = () => {
          const worker = registration.installing
          if (!worker) {
            return
          }

          worker.onstatechange = () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(new CustomEvent('grateful:sw-update-ready'))
            }
          }
        }

        void postMessageToWorker({ type: 'GET_VERSION' })
      },
      (error) => {
        console.error('Service Worker registration failed:', error)
      }
    )

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
    }
  }, [])

  return null
}
