# Switching on stream pause support

`NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED` is a build-time feature flag that controls whether donors see a **Pause** button on active streams in `/dashboard`.

It is evaluated in [`src/lib/config.ts`](../src/lib/config.ts) with an exact string check:

```ts
export const STREAM_PAUSE_SUPPORTED = process.env.NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED === 'true';
```

Anything other than the exact lowercase string `"true"` (unset, `"false"`, `"1"`, `"TRUE"`, or blank) leaves the flag off. `.env.example` ships with `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED="false"`.

## What the backend must support first

Leave `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED` off until **all** of the following are deployed and verified together:

1. **Contract methods and events.** The deployed `DonationVault` contract (`NEXT_PUBLIC_DONATION_VAULT_CONTRACT_ID`) must expose `pause_stream({ stream_id })` and `resume_stream({ stream_id })` (mirrored in [`src/lib/contractTypes.ts`](../src/lib/contractTypes.ts)) and emit the corresponding stream pause and resume events (`paused` and `resumed`).
2. **Backend event indexing.** `streamgive-backend` must index both events, persist the paused state (updating the stream's status to `PAUSED` on pause and back to `ACTIVE` on resume), and keep the stored balance up to date with what accrued up to the pause.
3. **Backend API stream status.** `GET /streams` must return `status: "PAUSED"` for paused streams (and `"ACTIVE"` once resumed). The frontend already accepts `ACTIVE`, `PAUSED`, and `CANCELLED` in [`src/lib/status.ts`](../src/lib/status.ts) and [`src/lib/api-schemas.ts`](../src/lib/api-schemas.ts).

### Why enabling the flag too early breaks the UI

When a donor confirms a pause in [`StreamControls`](../src/components/dashboard/StreamControls.tsx), the frontend submits `pause_stream` on chain, shows a success toast, and refreshes `/dashboard` from `GET /streams`.

If the backend does not index the pause event and keeps returning `status: "ACTIVE"`:

- The stream card still shows **Active** with a ticking `(est)` balance, even though accrual stopped on chain.
- **Pause**, **Top up**, and **Modify rate** remain visible instead of switching to **Resume**.
- The donor has no **Resume** button in the UI to restart the stream, and NGO withdrawals or donor top-ups against the paused stream will fail on chain.

## What a visitor sees with the flag off

When `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED` is unset or anything other than `"true"`:

- **Active streams on `/dashboard`:** The **Pause** button is hidden. Donors see the normal active-stream controls: **View details**, **Top up**, **Modify rate**, and **Cancel**.
- **Already-paused streams (safety fallback):** **Resume** is intentionally **not** gated by the flag (`paused || pauseSupported` in [`StreamControls.tsx`](../src/components/dashboard/StreamControls.tsx)). If `GET /streams` returns a stream with `status: "PAUSED"` (for example, paused directly on chain or before the flag was turned back off), the visitor still sees:
  - An amber **Paused** badge on the stream card in [`src/app/(main)/dashboard/page.tsx`](<../src/app/(main)/dashboard/page.tsx>).
  - The stored balance shown without the `(est)` label or live countdown (see [ESTIMATED_BALANCE.md](./ESTIMATED_BALANCE.md)), and no remaining-time readout or **Ending soon** badge.
  - **View details**, **Resume**, and **Cancel** buttons, with **Top up** and **Modify rate** hidden.
  - **Paused** as the status in [`StreamDetailsModal`](../src/components/streams/StreamDetailsModal.tsx), in [`NgoAdminStreamList`](../src/components/ngoAdmin/NgoAdminStreamList.tsx) (where **Withdraw** is hidden for non-`ACTIVE` streams), and in the exported CSV ([`src/lib/csv.ts`](../src/lib/csv.ts)).
  - Note: on `/dashboard`, the **Active** filter tab and active stream counter only include `ACTIVE` streams, so a `PAUSED` stream is listed under the **All** tab (and stays out of the ended list while its balance is positive).

## What changes when the flag is on

When `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED="true"`:

- Active streams on `/dashboard` show a **Pause** button alongside **Top up**, **Modify rate**, and **Cancel**.
- Clicking **Pause** opens an inline confirmation prompt (_"Pause this stream? Payments stop until you resume it."_) with **Yes, pause** and **Never mind**.
- Confirming calls `pause_stream({ stream_id })` on the `DonationVault` contract, shows an estimated fee while signing when available, displays a confirmation toast, and refreshes the stream list.
- Once the backend indexes the event and returns `status: "PAUSED"`, the card switches to the **Paused** badge, freezes the balance display, hides **Top up** and **Modify rate**, and replaces **Pause** with **Resume** (which confirms and calls `resume_stream({ stream_id })`).

## How to switch it on

Like every `NEXT_PUBLIC_*` variable in this app, `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED` is inlined by Next.js at **build time** (see [ENVIRONMENT.md](../ENVIRONMENT.md) and [DEPLOYMENT.md](./DEPLOYMENT.md)). Changing it at runtime without rebuilding or restarting has no effect.

- **Local development:** Set `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED="true"` in `.env.local` and restart `npm run dev`.
- **Vercel:** Add `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED` with value `true` in Project Settings → Environment Variables (per environment as needed) and trigger a redeploy.
- **Docker:** Passing `-e` or `--env-file` to `docker run` will not toggle this flag on an already-built image. The value must be present during `npm run build` (for example via a build-time `ARG`/`ENV` in the Docker build), followed by rebuilding and redeploying the image.

### Turning it back off

Set `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED="false"` (or remove it) and rebuild/redeploy. Active streams immediately stop showing **Pause**, while any stream whose backend status is already `PAUSED` continues to show **Resume** so donors are never stuck.

## Verification checklist

Before enabling pause support in production, verify on testnet or staging:

1. `GET /streams?donor=<address>` returns `status: "PAUSED"` after a `pause_stream` transaction confirms, and `"ACTIVE"` again after `resume_stream`.
2. With the flag off, `/dashboard` hides **Pause** on active streams.
3. With the flag set to `"true"` and the app rebuilt/restarted, `/dashboard` shows **Pause** on active streams.
4. Pausing a stream from `/dashboard` updates the card to the **Paused** badge, stops the `(est)` balance tick, hides **Top up** and **Modify rate**, and offers **Resume**.
5. Resuming the stream returns it to **Active** and restores **Top up**, **Modify rate**, and live balance estimation.
