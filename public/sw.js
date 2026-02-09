// Service Worker stub for Phase 1
// Full offline support with Serwist will be added in Phase 7

self.addEventListener('install', () => {
  console.log('Service Worker: Installed')
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activated')
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  // Pass-through for now - no caching in Phase 1
  event.respondWith(fetch(event.request))
})
