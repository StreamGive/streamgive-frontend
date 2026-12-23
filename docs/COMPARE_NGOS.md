# Comparing NGOs

`/ngos` lets a visitor select up to **three** NGOs and open them side by side
at `/ngos/compare?ids=...`. The page is read-only and needs no wallet: it is a
shortcut for comparing verification status, active streams and total committed
side by side before choosing where to donate.

## Selecting NGOs in the explorer

- Every NGO card in [`NgoExplorer`](../src/components/ngos/NgoExplorer.tsx) has
  a **Compare** button. Its `aria-pressed` state reflects whether the NGO is
  selected, and the label switches to **Remove from compare** when it is.
- The selection is capped at `MAX_COMPARE = 3`. Once three NGOs are selected,
  **Compare** is disabled on every other card until one is removed. Removing a
  selected NGO is always allowed.
- As soon as one NGO is selected, a status line tells the visitor
  "You can compare up to three NGOs." Once two or more are selected, it also
  shows a **Compare N NGOs** link to `/ngos/compare?ids=...`, with each ID
  passed through `encodeURIComponent` and joined by commas.
- Selecting an NGO does not navigate away from `/ngos`, and the explorer's
  search, sort and page state continue to work as usual.

## Where the selection is stored

The selection is **only in local React state**: `compareIds` is a
`useState<string[]>([])` inside `NgoExplorer`. It is:

- **not** written to `localStorage` or `sessionStorage`;
- **not** sent to the backend or stored against an account; and
- **not** kept in the `/ngos` URL while the visitor is selecting.

Because `NgoExplorer` is a client component mounted by `/ngos`, the selection
survives re-renders and client-side state changes on that page, but resets
when the component unmounts — for example after a full page reload, after
leaving `/ngos`, or after returning from another route.

The compare page itself does not read any remembered selection. It takes the
IDs from the URL query string, so a compare URL can be copied, bookmarked or
shared and will still render the same comparison. If a visitor reloads
`/ngos` after arriving from a compare link, the checkboxes start empty again.

## How the compare page works

[`src/app/(main)/ngos/compare/page.tsx`](<../src/app/(main)/ngos/compare/page.tsx>)
is a Server Component:

1. It reads `searchParams.ids`, splits it on commas, drops empty entries,
   removes duplicate IDs with a `Set`, and keeps the first three in order.
   This is a second enforcement of the limit, independent of the explorer
   button state — a hand-edited URL cannot show more than three columns.
2. It requests each remaining NGO in parallel with `getNgo(id)` from
   [`src/lib/api.ts`](../src/lib/api.ts) using `Promise.allSettled`. `getNgo`
   calls `GET /ngos/:id`, uses the 30-second Next.js server fetch
   revalidation cache, and returns `null` on a 404. Rejected requests and
   missing NGOs are skipped rather than failing the whole page.
3. If fewer than two valid NGO profiles remain (zero, one, or only one valid
   ID plus missing/failed ones), it renders the empty message
   "Select at least two NGOs to compare." Otherwise it renders a table with:

   - a column header per NGO linking to `/ngos/:id`;
   - **Verification** — `Verified` or `Not verified`;
   - **Streams** — `stats.activeStreamCount`;
   - **Committed** — `stats.totalCommitted` passed through
     [`formatAmount`](../src/lib/format-amounts.ts).

Each request failure is therefore handled by omission from the table. The
page has no client-side polling, no wallet connection and no contract calls;
its full API footprint is recorded in [PAGE_API_MAP](./PAGE_API_MAP.md).

The page sets its own metadata title and `robots: { index: false, follow: false }`
because a comparison is a transient selection rather than a canonical page.
A **Back to explorer** link returns to `/ngos`.

### Loading and layout states

[`src/app/(main)/ngos/compare/loading.tsx`](<../src/app/(main)/ngos/compare/loading.tsx>)
renders the heading and back link immediately, then a four-row, three-column
pulse skeleton that mirrors the comparison table. The main landmark is marked
`aria-busy="true"`, a visually hidden `role="status"` announces "Loading…",
and the skeleton animation is disabled under `motion-reduce`. On narrow
screens the table scrolls horizontally inside an `overflow-x-auto` wrapper
with a `min-w-[480px]` table.

## Changing the limit

`MAX_COMPARE = 3` is defined in two places:

- `src/components/ngos/NgoExplorer.tsx` (selection buttons and status copy);
- `src/app/(main)/ngos/compare/page.tsx` (URL-side ceiling).

Change both together. The explorer's message
`Explorer.compareLimit` in `messages/en.json` (and `es.json`/`fr.json`) also
states the number in words, and the compare loading skeleton assumes three
columns, so update those when the limit changes. The copy and labels for this
feature live under the `Explorer` namespace in `messages/*.json`; see
[I18N](./I18N.md) for adding or translating keys.

## Manual verification

With the app and backend running:

1. Open `/ngos`, select two or three NGOs, and follow **Compare N NGOs**.
2. Confirm the table shows only the selected columns and that its links open
   each profile.
3. Open `/ngos/compare?ids=ID1,ID1,ID2,ID3,ID4` directly and confirm duplicate
   removal and that only the first three unique IDs are used.
4. Open `/ngos/compare?ids=ID1` and `/ngos/compare` and confirm the empty
   message appears.
5. Reload `/ngos` and confirm the selection resets; reload the compare URL
   directly and confirm the comparison still renders from the query string.
