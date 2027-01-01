import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST, { directoryIndex: null, cleanURLs: false })

// Only serve the shell as a fallback for offline same-origin navigation.
// Live Botpress requests and messages never enter the app's service-worker cache.
const appShell = createHandlerBoundToURL('/index.html')
registerRoute(new NavigationRoute(async (options) => {
  try {
    return await fetch(options.request)
  } catch {
    return appShell(options)
  }
}))

self.skipWaiting()
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
