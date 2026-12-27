# Data-fetching strategy

Public NGO content is fetched in Server Components. Wallet-dependent views
fetch in browser effects after the wallet is available; the public impact
page also fetches in the browser to refresh its totals periodically. Client
Components can still have an initial server-rendered shell, but their
effect-driven API data loads in the browser.

The shared HTTP helpers live in [src/lib/api.ts](../src/lib/api.ts) and use
`NEXT_PUBLIC_API_URL` (default `http://localhost:3000`). Signed platform-admin
requests use [src/lib/adminApi.ts](../src/lib/adminApi.ts).

## Rendering and refresh behavior by route

| Route / view | Data-fetching location | Data and refresh policy |
| --- | --- | --- |
| `/` landing stats strip | Server, in [StatsStrip](../src/components/landing/StatsStrip.tsx) | `loadPlatformImpact()`; NGO list and profiles use 30-second server fetch revalidation. No browser polling. |
| `/ngos` | Server, in [the explorer page](../src/app/ngos/page.tsx) | `getNgos()`, then `getNgo()` per NGO, all with 30-second revalidation. The client `NgoExplorer` filters, sorts, and paginates the supplied list locally. |
| `/ngos/[id]` | Server, in [the profile page](../src/app/ngos/[id]/page.tsx) | `getNgo(id)` with 30-second revalidation, plus `getStreams({ ngo: id })` for recent streams with no explicit revalidation option. No browser polling. |
| `/ngos/[id]/donate` | Server page with a client donation form | [The page](../src/app/ngos/[id]/donate/page.tsx) loads `getNgo(id)` with 30-second revalidation. `CreateStreamForm` reads wallet/token state and submits transactions in the browser. |
| `/ngos/[id]/donate/success` | Server, in [the success page](../src/app/ngos/[id]/donate/success/page.tsx) | NGO profile uses 30-second revalidation; a streams fetch checks the supplied stream ID, with no explicit revalidation option. No polling to wait for indexing. |
| `/embed/[ngoId]` | Server page with a client donation form | [The widget page](../src/app/embed/[ngoId]/page.tsx) loads the NGO profile with 30-second revalidation. Wallet and transaction interactions run in the browser. No API polling. |
| `/dashboard` | Client, in [the donor dashboard](../src/app/dashboard/page.tsx) | `getStreams({ donor: address })` on wallet connection/change, after stream actions, and every **30 seconds** while the tab is visible. Polling stops when hidden and refreshes immediately when visible again. |
| `/impact` | Client, in [the impact page](../src/app/impact/page.tsx) | `loadPlatformImpact()` immediately on mount and every **20 seconds**, plus explicit retry. Polling pauses while the tab is hidden, and one fetch runs when it becomes visible again. |
| `/ngo-admin` | Client, in [the NGO admin page](../src/app/ngo-admin/page.tsx) | `lookupNgoByAddress(address)`, then `getStreams({ ngo: match.id })` for a verified NGO. Runs on wallet connection/change, retry, and after withdrawals. **No timed polling currently.** |
| `/ngo-admin` withdrawal history | Client, in [WithdrawalHistory](../src/components/ngoAdmin/WithdrawalHistory.tsx) | `getWithdrawals(ngoId)` on mount, NGO ID change, or retry. The parent refresh temporarily unmounts this panel, so it fetches again when remounted after a withdrawal. No timer. |
| `/apply` | Client, in [the application page](../src/app/apply/page.tsx) | `getApplicationStatus(address)` on wallet connection/change. Registration and application submission happen on user action. No polling. |
| `/platform-admin` | Client, in [the platform admin page](../src/app/platform-admin/page.tsx) | Fetches signed application lists and the NGO list on wallet/status-filter changes and after review/revoke actions. No polling. |

## Revalidation, polling, and freshness

`getNgos()` and `getNgo()` set `next: { revalidate: 30 }` for server-side
fetches. This is a cache revalidation interval, not a browser refresh timer
or a promise that an already-open page updates every 30 seconds. The same
helpers are also called from Client Components; their `next` option does
not create a browser-side Next.js data cache or refresh scheduler.

Streams, address lookups, withdrawal history, and application-status helpers
have no explicit Next.js revalidation option. Their callers decide when to
fetch. Dashboard balances also update locally every **1 second** using the
last stream balance, rate, and timestamp; this is an estimate and makes no
network request. Dashboard and NGO explorer sorting, filtering, and
pagination use the already-fetched lists rather than requesting individual
result pages from the backend.

Transactions go through the Soroban clients rather than the HTTP read API.
The backend indexer can lag behind a confirmed transaction, so an immediate
HTTP refresh may still return older values. Dashboard top-ups and
cancellations apply optimistic local updates before refreshing; subsequent
API results replace them. Rate modification fetches the donor's stream list
again immediately before computing the new rate. See
[CONTRACT_CALLS.md](./CONTRACT_CALLS.md) for the transaction flows.

## Polling intervals

Every timer-driven refresh in the browser is listed here. All of them stop
their interval while the tab is hidden and run one immediate refresh when the
tab becomes visible again.

| Interval | Where | Why this value | What pauses it | How to change it |
| --- | --- | --- | --- | --- |
| **30 s** | `POLL_INTERVAL_MS` in [useDonorStreams.ts](../src/lib/useDonorStreams.ts), used by the donor dashboard | Keeps balances and withdrawn amounts from going stale while the tab stays open. One request (`getStreams({ donor })`) per tick, so it can be fairly frequent. | Hidden tab; no connected wallet (no address, no polling). Unmounting the page or switching wallets clears it and drops in-flight responses. | Edit the constant. Keep it well under the 60 s backend status poll, which is meant to be the slower of the two. |
| **20 s** | `POLL_INTERVAL_MS` in [the impact page](../src/app/(main)/impact/page.tsx) | There is no push channel (websocket or SSE) from the backend, so "live" totals are simulated by re-fetching on a timer. Each tick costs 1 + N requests (see below), which is why it is not shorter. | Hidden tab; unmounting the page. Retry restarts the effect and fetches at once. | Edit the constant. The "Updates automatically every N seconds" text on the page reads the same constant, so it follows. |
| **60 s** | `BACKEND_STATUS_POLL_MS` in [BackendStatusNotice.tsx](../src/components/common/BackendStatusNotice.tsx) | The readiness probe hits the database and the Stellar RPC and is rate-limited by the backend, so it is deliberately much slower than the stream poll. | Hidden tab; unmounting the notice. Each check aborts the one before it. | Edit the exported constant. |
| **1 s** | `TICK_MS` in [useSharedClock.ts](../src/lib/useSharedClock.ts) | Drives the estimated balance and the "time remaining" and "updated ago" text. It makes **no network request**; it only recomputes from the last fetched values. | Hidden tab; no subscribers (the one shared interval is cleared when the last component unsubscribes). | Edit the constant. All consumers share the one timer. |

The NGO and profile fetches that run on the server use a separate
30-second `revalidate` cache window. That is not a polling interval; see the
section above.

## Shared hooks

### `useSharedClock`

[`src/lib/useSharedClock.ts`](../src/lib/useSharedClock.ts) provides one shared
"now" timestamp for UI that needs to update on a clock, such as estimated
stream balances and relative-time labels.

- **Inputs:** none.
- **Return value:** `number` - the current `Date.now()` value. On the server
  render it returns `0` (`getServerSnapshot`), so clock-derived estimates should
  only appear after hydration.
- **How it works:** built on `useSyncExternalStore`. All subscribers share one
  module-level `now` value and one `setInterval` tick (`TICK_MS = 1000`).
- **Lifecycle and cleanup:** the first subscriber registers a `visibilitychange`
  listener and starts the interval when the document is visible (it also ticks
  immediately). When the tab becomes hidden, the interval is cleared. When the
  tab becomes visible again and there are still subscribers, it restarts and
  ticks immediately. When the last subscriber unsubscribes, the interval is
  cleared and the `visibilitychange` listener is removed. No network requests
  are made.

### `useDonorStreams`

[`src/lib/useDonorStreams.ts`](../src/lib/useDonorStreams.ts) loads the streams
for a connected donor wallet and keeps them fresh while the donor dashboard is
open.

- **Inputs:**
  - `address: string | null` - the connected donor wallet address. When `null`,
    there is nothing to load.
  - `onFirstLoad?: (streams: Stream[]) => void` - optional callback invoked
    after a successful fetch when `firstLoadDone` is still `false`. The latest
    callback is read from a ref. `firstLoadDone` is set after the first
    successful callback and is reset only when `address` is falsy (the
    `refresh()` no-address path clears it); changing from one non-null address
    to another does not reset it.
- **Return value:** `{ streams: Stream[]; loading: boolean; loadError: boolean; refresh: () => void }`
  - `streams` - the latest stream list for the current address (empty array when
    no address is selected or before data is available).
  - `loading` - `true` while the initial/address-change fetch is in flight.
  - `loadError` - `true` when the latest current request fails.
  - `refresh` - manually re-fetches the current donor's streams.
- **How it works:** when `address` changes, stale state is cleared during render
  (`streams` reset, error cleared, loading set to `true`) to avoid showing the
  previous wallet's streams. `refresh()` uses `useLatestRequest` so only the
  most recent request can update state; it calls `getStreams({ donor: address }, signal)`.
- **Polling and updates:** after mount/address change, it performs a fetch. It
  also uses `usePolling` with `intervalMs = 30_000`, `enabled = Boolean(address)`,
  and the same request guard. Background polls are quiet (they do not flip
  `loading` to `true`), but a current poll response updates `streams`, clears
  `loadError`, and clears `loading`. Starting a poll/manual refresh supersedes
  an in-flight request; stale or aborted responses are ignored.
- **Lifecycle and cleanup:** `useLatestRequest` aborts/cancels the in-flight
  request on unmount and whenever a newer request begins. `usePolling` stops its
  interval and visibility listener on cleanup (and pauses while hidden). If
  `address` becomes falsy, `refresh()` cancels outstanding work, clears streams,
  and resets the first-load guard.

When a poll fails, the dashboard and impact page keep showing the last data
they loaded and show a refresh error rather than blanking the list.

## Known 1+N fetch in platform impact

[loadPlatformImpact](../src/lib/impact.ts) is shared by the landing stats
strip and `/impact`. Each invocation:

1. Fetches the NGO list once with `getNgos()` (`GET /ngos`).
2. Fetches every returned NGO's profile concurrently with `getNgo(id)`
   (`GET /ngos/:id`) using `Promise.allSettled`.
3. Sums committed amounts, withdrawn amounts, and active stream counts.

For N NGOs, that is **1 + N fetch calls** per invocation. On the landing
page the calls run on the server and can use the 30-second fetch cache. On
`/impact`, each open page repeats 1 + N browser requests every 20 seconds,
as well as on initial load and retry. With 100 NGOs, one page makes 101
requests per refresh. `/ngos` separately uses the same list-plus-profiles
pattern to populate its cards.

There is no platform-wide aggregate endpoint or websocket/SSE subscription
in this flow. A backend aggregate endpoint would remove the per-NGO fan-out;
longer intervals or backoff could reduce polling load. These are possible
improvements, not current behavior.

Failed or missing individual profiles are skipped, so totals can be partial
while `ngoCount` still reflects the full list length. Donor counts are not
summed because one donor can support multiple NGOs. If the initial list
request fails, the loader rejects: the landing strip hides itself, while
`/impact` shows an error and retry. If a later impact refresh fails, the
page keeps its last successful totals and displays a stale-data notice.

## Request lifecycle and failures

The helpers in `api.ts` impose a **10-second timeout**. Helpers accepting a
caller `AbortSignal` combine it with that timeout. `getNgo()` returns `null`
for a genuine 404 and throws for other unsuccessful responses.

Dashboard, NGO admin, and platform admin use
[useLatestRequest](../src/lib/useLatestRequest.ts) to supersede older
refreshes and check that a response is still current before setting state.
This also guards helpers that do not accept the caller's signal. Dashboard
and NGO admin clear data belonging to a previous wallet when the address
changes. Impact and withdrawal history use effect cleanup guards and abort
controllers. Impact clears its interval and aborts its latest refresh on
cleanup; it does not use the shared latest-request guard.

Keep these rendering boundaries, intervals, and failure behavior in sync
with the source when changing a fetch path.
