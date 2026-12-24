# Component architecture

An overview of `src/components/`, grouped by directory, for finding where
to add or modify UI. Page-level composition lives in `src/app/**/page.tsx`
and isn't repeated here — this covers the reusable pieces those pages render.

```
src/components/
├── apply/
│   └── ApplicationStatusPanel.tsx - Shows an NGO application's status (pending, approved, rejected), with the reviewer note on rejection. Used on the apply page.
├── common/
│   ├── AppShell.tsx             - Wraps every route in the persistent chrome (banners, progress bar) and the wallet and toast providers; skips the chrome on /embed/*. Used by src/app/layout.tsx.
│   ├── BackendStatusNotice.tsx  - App-wide notice shown when the backend readiness probe fails. Polls every 60s, pauses while the tab is hidden. Rendered by AppShell.
│   ├── ConnectWalletPrompt.tsx  — "Please connect your wallet" card shown in place of a protected page/form's content.
│   ├── CopyAddressButton.tsx    — Copies a full address to the clipboard, showing a brief label change as confirmation.
│   ├── CopyLinkButton.tsx       — Copies the current page URL to the clipboard, with the same confirmation style.
│   ├── EnvironmentBanner.tsx    — Persistent banner shown on every page whenever the app isn't pointed at mainnet.
│   ├── OfflineBanner.tsx        - Alert banner shown when the browser goes offline, so failed requests aren't mistaken for an outage. Rendered by AppShell.
│   ├── OfflineView.tsx          - Full-page "you're offline" view with a retry button. Used by the /offline page.
│   ├── RouteProgressBar.tsx     — Top-of-page progress indicator shown during route transitions.
│   ├── ServiceWorkerRegister.tsx - Renders nothing; registers /sw.js on mount and ignores failures. Mounted in src/app/layout.tsx.
│   └── ShareButton.tsx          - Opens the native share sheet when available, otherwise copies the page link. Used on the NGO profile page.
├── dashboard/
│   ├── EndingSoonBadge.tsx      - Amber badge for a stream that is close to running out of funds. Used on the dashboard page.
│   └── StreamControls.tsx       — Donor controls for an active stream: top up, modify the rate, or cancel it.
├── donate/
│   ├── ConfirmDonationSummary.tsx - Confirmation dialog shown before a donor signs: NGO, token, amount, per-second rate, duration and end date, with Cancel and Confirm & Sign buttons. Used by CreateStreamForm.
│   ├── CreateStreamForm.tsx     — Form to start a new donation stream to an NGO (amount, token, duration).
│   ├── RatePreview.tsx          - Shows the per-second rate for the entered amount, a "too small" warning, and the remainder that stays in the stream's balance. Used by CreateStreamForm.
│   ├── TokenPicker.tsx          - Radio choice between XLM, USDC and a custom token contract address, with address validation messages. Used by CreateStreamForm.
│   └── streamCalculations.ts    - Pure helpers: calculateStreamRate (rate, leftover and effective total for a deposit and duration) and calculateMaxSpendable (balance minus the native XLM reserve). Used by CreateStreamForm.
├── embed/
│   └── EmbedAutoResizer.tsx     - Posts the widget's height to the parent window as streamgive:resize so a host page can resize its iframe. Used on the embed page.
├── faq/
│   └── FaqAccordion.tsx         - Accessible expand/collapse list of questions with an expand-all toggle. Used on the FAQ page.
├── landing/
│   ├── HowItWorks.tsx           — Static three-step "how it works" section on the landing page.
│   ├── StatsStrip.tsx           — Server-rendered platform stats strip (total committed, active streams, verified NGOs).
│   └── StatsStripSkeleton.tsx   - Loading placeholder with the same shape as StatsStrip. Used as its Suspense fallback on the landing page.
├── layout/
│   ├── Footer.tsx               — Site-wide footer with links to GitHub and the docs repo.
│   ├── Header.tsx                — Site-wide nav bar: logo, page links, wallet connect button, mobile menu.
│   ├── LocaleSwitcher.tsx        - Language dropdown that writes the NEXT_LOCALE cookie and refreshes the page. Used in Header.
│   ├── Logo.tsx                  — The StreamGive mark as an inline SVG.
│   └── ThemeToggle.tsx           — Button that overrides the system color scheme and toggles light/dark mode.
├── ngoAdmin/
│   ├── EmbedSnippet.tsx         — Generates the iframe embed snippet an NGO pastes into their own site, with size presets.
│   ├── NgoAdminStreamList.tsx   — Filterable, sortable list of an NGO's incoming streams, with per-stream withdraw/details actions.
│   ├── WithdrawButton.tsx       — Lets an NGO withdraw the available balance from one of its streams.
│   └── WithdrawalHistory.tsx    — Past withdrawal transactions for an NGO, for reconciling against what's actually been pulled out.
├── ngos/
│   ├── DonateQrCode.tsx         — QR code linking to an NGO's donate page, with a PNG download link for offline/print sharing.
│   ├── NgoCardSkeleton.tsx      — Loading placeholder matching the shape of a rendered NGO card.
│   └── NgoExplorer.tsx          — Searchable, sortable, paginated grid of verified NGOs.
├── platformAdmin/
│   ├── ApplicationQueue.tsx     - Status tabs (pending, approved, rejected), the application cards and the load-more button. Used by the platform-admin page.
│   ├── ApplicationReviewActions.tsx - The review column of an application card: reviewer note, approve and reject confirm steps, and retry. Used by ApplicationQueue.
│   ├── VerifiedNgoList.tsx      - List of verified NGOs with a revoke confirm step. Used by the platform-admin page.
│   ├── useApplicationReview.ts  - Hook holding the approve and reject flow, including the fee estimate and confirm steps. Used by the platform-admin page.
│   ├── usePlatformAdminData.ts  - Hook that loads the application queue (per status, with load more) and the verified NGO list for the admin wallet. Used by the platform-admin page.
│   └── useRevokeNgo.ts          - Hook holding the revoke flow for a verified NGO, with its confirm step. Used by the platform-admin page through VerifiedNgoList.
├── streams/
│   └── StreamDetailsModal.tsx   — Modal showing the full detail of a single stream (donor, token, rate, balance, timestamps).
├── toast/
│   └── ToastProvider.tsx        — Context provider for transient success/error/info toast notifications.
└── wallet/
    ├── ConnectWalletButton.tsx — Connect/disconnect button showing the truncated address and a wrong-network warning.
    └── WalletProvider.tsx      — Context provider wrapping StellarWalletsKit: connection state, signTransaction, signMessage.
```

## Conventions

- Directories are grouped by feature/audience (`dashboard`, `donate`,
  `ngoAdmin`, `ngos`) or by cross-cutting concern (`common`, `layout`,
  `toast`, `wallet`), not by component type.
- Components that call contracts or the backend own their submit state and
  error handling locally (`useState`, `useToast`) rather than through a
  shared data layer — see `StreamControls.tsx` and `WithdrawButton.tsx`.
- `WalletProvider` and `ToastProvider` are the only two React contexts in
  the app; both are mounted once near the root layout and consumed via
  their `useWallet()` / `useToast()` hooks.
- Loading, empty and error states follow
  [STATE_CONVENTIONS.md](./STATE_CONVENTIONS.md) — match its wording and
  reuse `RouteLoading`, `RouteError`, `NgoCardSkeleton` and
  `ConnectWalletPrompt` rather than writing new variants.
## ShareButton

[ShareButton](../src/components/common/ShareButton.tsx) uses 
avigator.share (Web Share API) when available and falls back to clipboard copy via useCopyToClipboard().

- **Behavior:** Checks 
avigator.share via useSyncExternalStore (false on SSR); shares ${origin} or location.href; ignores AbortError; falls back to clipboard on other errors or missing API, with ole="status" announcements.
- **Fallback environments:** Desktop Firefox/unsupported browsers, non-HTTPS/non-localhost contexts, initial SSR render, and runtime share rejections.
