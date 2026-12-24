# Offline and backend status banners

Two app-wide alerts explain why requests may be failing. Both are client
components rendered by [`AppShell`](../src/components/common/AppShell.tsx) on
every route **except** `/embed/*`, whose iframe host page should keep its own
chrome (see [EMBED](./EMBED.md)). Both use `role="alert"` so screen readers
announce them without moving focus.

| Banner                | Component                                                                 | What it tells the visitor                                            |
| --------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Offline banner        | [`OfflineBanner`](../src/components/common/OfflineBanner.tsx)             | The browser itself has lost its connection, not the service.         |
| Backend status notice | [`BackendStatusNotice`](../src/components/common/BackendStatusNotice.tsx) | The service's readiness probe failed, even if the visitor is online. |

`AppShell` renders them above the rest of the page chrome, in the order
offline banner, backend status notice, environment banner.

## `OfflineBanner`

### When it shows

`OfflineBanner` is driven by the browser's online/offline state, not by a
network request:

- On mount it starts from `navigator.onLine`. While server rendering there is
  no `navigator`, so it assumes online and renders nothing into the
  server-rendered HTML.
- It listens for the window `offline` event and shows a red alert banner
  immediately when that fires. It listens for the window `online` event and
  hides the banner when connectivity returns.
- It does not poll, retry or call the API, and it removes both event listeners
  on unmount.

Its alert reads (from the `OfflineBanner.offline` message): "You're offline.
Check your connection — donations and wallet actions will resume when you're
back online." The wording deliberately distinguishes a connection problem
from a backend outage.

### How it is tested

[`OfflineBanner.test.tsx`](../src/components/common/OfflineBanner.test.tsx)
covers:

- rendering an accessible `role="alert"` banner when the browser starts
  offline;
- rendering nothing while online;
- showing on an `offline` event and removing on an `online` event;
- stopping its event listeners after unmount.

[`AppShell.test.tsx`](../src/components/common/AppShell.test.tsx) also checks
that the banner is rendered on ordinary routes and omitted on `/embed/*`.
Run them with:

```bash
npm test -- src/components/common/OfflineBanner.test.tsx src/components/common/AppShell.test.tsx
```

### How to change the text

Edit `OfflineBanner.offline` in all three locale files:

- [`messages/en.json`](../messages/en.json)
- [`messages/es.json`](../messages/es.json)
- [`messages/fr.json`](../messages/fr.json)

The component reads the `OfflineBanner` namespace with `useTranslations`.
Keep the same key and namespace unless you also update the component. Follow
the plain-language rules in [WRITING](./WRITING.md), and see [I18N](./I18N.md)
for the general message workflow. The locale-key and placeholder parity tests
fail if the key is missing from, extra in, or interpolates differently in a
locale.

## `BackendStatusNotice`

### When it shows

`BackendStatusNotice` polls `getBackendReady()` from
[`src/lib/api.ts`](../src/lib/api.ts), which calls `GET {NEXT_PUBLIC_API_URL}/health/ready`.
The probe is successful only when the HTTP response is OK and its JSON body
has `status: "ok"`; a non-OK response, invalid JSON or network failure is
treated as unavailable.

The notice starts in an `unchecked` state and renders nothing. It becomes an
amber `role="alert"` banner only when a check reports `unavailable`, and
disappears again after a later check succeeds. Its polling rules are:

- On mount, if the tab is visible, it checks immediately and then every
  `BACKEND_STATUS_POLL_MS` (exported as `60_000`, i.e. 60 seconds). The
  identical `60 s` entry and the reason for its slow rate are documented in
  [DATA_FETCHING](./DATA_FETCHING.md) and [PAGE_API_MAP](./PAGE_API_MAP.md).
- Polling stops while `document.visibilityState` is `hidden`: the interval is
  cleared and any in-flight request is aborted. Becoming visible again runs
  one immediate check and restarts the interval.
- Each check aborts the previous in-flight request before starting a new one,
  so a slow response cannot overwrite a newer result.
- Unmounting clears the interval, aborts the in-flight request and removes the
  `visibilitychange` listener.

Because a browser that is offline also fails the readiness probe, both
banners can be visible at once: the red offline banner appears above the
amber backend notice. The offline banner explains the local connection
problem; the backend notice reports the failed service probe independently.

### How it is tested

[`BackendStatusNotice.test.tsx`](../src/components/common/BackendStatusNotice.test.tsx)
covers:

- showing the accessible notice when the readiness probe reports unavailable;
- showing nothing while the backend is available;
- hiding the notice after a later check succeeds;
- polling at the configured 60-second rate;
- pausing while the tab is hidden and checking immediately when visible
  again;
- aborting a previous in-flight check instead of letting it overlap;
- clearing the interval and listener on unmount.

[`AppShell.test.tsx`](../src/components/common/AppShell.test.tsx) checks it is
rendered on ordinary routes and omitted on `/embed/*`. Run them with:

```bash
npm test -- src/components/common/BackendStatusNotice.test.tsx src/components/common/AppShell.test.tsx
```

### How to change the text

Edit `BackendStatusNotice.unavailable` in `messages/en.json`, `messages/es.json`
and `messages/fr.json` (the same three locale files listed above). The
component reads the `BackendStatusNotice` namespace with `useTranslations`;
the key and namespace must match unless you update the component as well. Keep
the calm, next-step wording rules from [WRITING](./WRITING.md), and run the
i18n parity tests (`npm test`) after any message change. The current English
copy is: "The service is temporarily unavailable. This isn't a problem with
your connection — please try again shortly."
