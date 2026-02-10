const SW_VERSION = 'phase7-v1'
const APP_SHELL_CACHE = `grateful-app-shell-${SW_VERSION}`
const RUNTIME_CACHE = `grateful-runtime-${SW_VERSION}`

const APP_SHELL_URLS = [
  '/',
  '/login',
  '/onboarding',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_URLS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
      await self.clients.claim()
    })()
  )
})

function isSupabaseRequest(url) {
  return url.hostname.includes('supabase.co') || url.pathname.startsWith('/rest/v1') || url.pathname.startsWith('/auth/v1')
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.woff') ||
    url.pathname.endsWith('.ttf') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.jpeg') ||
    url.pathname.endsWith('.gif') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.webp')
  )
}

async function networkFirstNavigation(request) {
  const runtimeCache = await caches.open(RUNTIME_CACHE)

  try {
    const networkResponse = await fetch(request)
    runtimeCache.put(request, networkResponse.clone())
    return networkResponse
  } catch {
    const cachedResponse = await runtimeCache.match(request)
    if (cachedResponse) {
      return cachedResponse
    }

    return (await caches.match('/')) || Response.error()
  }
}

async function cacheFirstStatic(request) {
  const runtimeCache = await caches.open(RUNTIME_CACHE)
  const cached = await runtimeCache.match(request)

  if (cached) {
    fetch(request)
      .then((fresh) => runtimeCache.put(request, fresh.clone()))
      .catch(() => {})
    return cached
  }

  try {
    const networkResponse = await fetch(request)
    runtimeCache.put(request, networkResponse.clone())
    return networkResponse
  } catch {
    return cached || Response.error()
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  if (request.method !== 'GET' || isSupabaseRequest(url)) {
    event.respondWith(fetch(request))
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
    return
  }

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirstStatic(request))
    return
  }

  event.respondWith(fetch(request))
})

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') {
    return
  }

  if (event.data.type === 'GET_VERSION') {
    event.source?.postMessage({ type: 'SW_VERSION', version: SW_VERSION })
    return
  }

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
