# Documentation index

Every guide in the repository, with one line on what it covers.

## Root guides

- [README](../README.md): what the app is, the stack, local development, deployment and troubleshooting.
- [CONTRIBUTING](../CONTRIBUTING.md): setup, running unit and E2E tests, linting and the accessibility checklist.
- [ENVIRONMENT](../ENVIRONMENT.md): every `NEXT_PUBLIC_*` variable with its development default and production requirement.
- [SECURITY](../SECURITY.md): how to report a vulnerability privately.
- [CHANGELOG](../CHANGELOG.md): notable changes to the project.

## Setup and deployment

- [LOCAL_BACKEND](./LOCAL_BACKEND.md): run the frontend against a local backend and the testnet contracts.
- [local-backendd](./local-backendd.md): an identical copy of LOCAL_BACKEND.
- [DEPLOYMENT](./DEPLOYMENT.md): deploy to Vercel or Docker, and the environment variables each needs.
- [OFFLINE_FALLBACK](./OFFLINE_FALLBACK.md): what the service worker caches, what it never caches, and how to test the offline page.
- [WALLET_TROUBLESHOOTING](./WALLET_TROUBLESHOOTING.md): fixes for common wallet connection problems.
- [WALLET_SUPPORT_MATRIX](./WALLET_SUPPORT_MATRIX.md): which wallets the kit offers and what has been tested with each.

## Architecture

- [COMPONENTS](./COMPONENTS.md): a tree of `src/components/` with a line on each component.
- [STATE_ARCHITECTURE](./STATE_ARCHITECTURE.md): the wallet and toast contexts and the signature cache.
- [STATE_CONVENTIONS](./STATE_CONVENTIONS.md): the loading, empty and error state patterns and wording.
- [DATA_FETCHING](./DATA_FETCHING.md): server and client data loading, revalidation and polling.
- [PAGE_API_MAP](./PAGE_API_MAP.md): a table of the API routes and contract calls each page uses and how often it refreshes.
- [CONTRACT_CALLS](./CONTRACT_CALLS.md): every Soroban contract method the app calls and the UI flow behind it.
- [adr/](./adr/README.md): accepted architecture decision records and the template for new ones.

## Features

- [ADMIN_AUTH](./ADMIN_AUTH.md): how admin API requests are authenticated with a signed message.
- [CSP](./CSP.md): Content Security Policy configuration.
- [ERROR_REPORTING](./ERROR_REPORTING.md): error reporting setup and usage.
- [RELEASE](./RELEASE.md): release process and checklist.
- [COMPARE_NGOS](./COMPARE_NGOS.md): how the NGO explorer selects up to three NGOs to compare, where the selection lives, and how the compare page renders it.
- [EMBED](./EMBED.md): embed the donate widget in an iframe on another site.
- [I18N](./I18N.md): how translations are wired up and how to add a language.
- [STREAM_PAUSE](./STREAM_PAUSE.md): backend prerequisites, off-state UI behavior, and how to enable `NEXT_PUBLIC_STREAM_PAUSE_SUPPORTED`.
- [STATUS_BANNERS](./STATUS_BANNERS.md): when the offline banner and backend status notice appear, how they are tested, and how to change their text.

## Design and accessibility

- [DESIGN](./DESIGN.md): colour tokens, type scale, spacing rules and shared components.
- [THEMING](./THEMING.md): Tailwind v4 theme tokens and the dark mode strategy.
- [ACCESSIBILITY](./ACCESSIBILITY.md): focus, contrast and interaction patterns to follow.
- [WRITING](./WRITING.md): rules and a reviewer checklist for plain language interface text.

## Reference

- [GLOSSARY](./GLOSSARY.md): terms used across the app, such as streams, rates and stroops.
- [ESTIMATED_BALANCE](./ESTIMATED_BALANCE.md): how the dashboard estimates a live balance, when it clamps or stops, and why it drifts from the chain.
