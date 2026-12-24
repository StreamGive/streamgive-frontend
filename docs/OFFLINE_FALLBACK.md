# Offline fallback

StreamGive ships a small service worker that shows a static offline page when a
top-level navigation fails because the visitor has no network connection. It is
intentionally narrow: it does not cache app data or API responses.

## Files

- `public/sw.js` — service worker (cache name, install/activate/fetch logic).
- `public/offline.html` — the static page shown when offline.
- `src/components/common/ServiceWorkerRegister.tsx` — registers `/sw.js` on the
  client when `navigator.serviceWorker` is available over HTTP(S).
- `src/lib/serviceWorkerUtils.ts` — the request-filter logic mirrored by the
  service worker and covered by unit tests.
- `src/components/common/OfflineBanner.tsx` — a separate in-app banner that
  reacts to the browser's online/offline events (not the service worker cache).

## What is cached

Only one asset is precached, during service worker install:

- `/offline.html` (stored in cache `streamgive-offline-v1`)

The cache name is `streamgive-offline-v1` (`CACHE_NAME` in `public/sw.js` and
`src/lib/serviceWorkerUtils.ts`). On activate, the service worker deletes any
old caches whose name does not match and then calls `clients.claim()`.

## What is never cached or intercepted

The fetch handler ignores anything outside the offline-navigation fallback:

- Non-`GET` requests (for example `POST`, `PUT`, `DELETE`).
- API routes (`/api/*`).
- Next.js data requests (`/_next/data/*`).
- Cross-origin requests (anything whose origin is not the app origin), which
  includes Stellar RPC/Horizon and wallet-provider traffic.
- Non-navigation requests (assets, fetch/XHR, etc.). Only requests with
  `request.mode === 'navigate'` receive the offline fallback.

This means wallet, contract, and backend calls always go to the network and are
never served from cache.

## How the fallback works

For a same-origin navigation `GET`, the service worker tries the network first.
If the network request fails (for example the device is offline), it responds
with the cached `/offline.html`. If the cache entry is missing, it returns a
plain `503 Service Unavailable` response.

The offline page is self-contained (inline styles, no external assets), supports
light/dark color schemes, and includes a "Try again" button that reloads the
page.

## How to test

1. Run the app (`npm run dev`) and open it in a browser.
2. Confirm the service worker is registered: DevTools → Application → Service
   Workers (or `navigator.serviceWorker.getRegistrations()` in the console).
3. Confirm the precache: DevTools → Application → Cache Storage should contain
   `streamgive-offline-v1` with `/offline.html`.
4. Simulate offline mode (DevTools → Network → Offline), then navigate to a
   route such as `/ngos`. The static offline page should appear.
5. Click "Try again" (or go back online and reload) to recover.
6. While still inspecting requests, verify that `/api/*` calls and cross-origin
   requests are not served from the service worker cache.

Automated coverage for the request-filter rules and the expected offline assets
lives in `src/lib/offlineFallback.test.ts`.
