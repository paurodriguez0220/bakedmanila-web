# bakedmanila-web

Storefront for BakedManila — cookies & banana bread, made to order, Quezon City.

Menu → product detail → cart → checkout → order confirmation → order lookup, built as an
installable, mobile-first Progressive Web App against the
[bakedmanila-api](https://github.com/paurodriguez0220/bakedmanila-api) pre-order API.

**[Screenshot placeholder — menu page on mobile]**

## Stack

React 19 + TypeScript + Vite, Tailwind CSS v4, React Router, TanStack Query, Zustand
(cart persistence), React Hook Form + Zod (checkout validation).

## Run locally

1. **Start the API first** — this app has no data of its own. Clone and run
   [bakedmanila-api](https://github.com/paurodriguez0220/bakedmanila-api) per its README; it
   must be listening on `http://localhost:5127` (dev CORS on the API is locked to
   `http://localhost:5173`, the Vite default).
2. Copy the environment file and install dependencies:

       cp .env.example .env.local
       npm install

   `.env.local` only needs `VITE_API_BASE_URL` (defaults to `http://localhost:5127`).
3. Start the dev server:

       npm run dev

   Open `http://localhost:5173`.

## Test & Storybook

    npm test              # vitest run — full suite
    npm run test:watch    # vitest, watch mode
    npm run storybook     # component explorer at :6006
    npm run build-storybook

## Design system

Visual language, color tokens, typography, and mobile/touch rules are documented in
[`DESIGN.md`](./DESIGN.md) — the "Warm Signature" system. Every component styles itself
from the six tokens defined there; no ad-hoc hex values in component code.

## Progressive Web App

Built with `vite-plugin-pwa` (`registerType: 'autoUpdate'`, Workbox service worker
generated at build time). Installable to a phone home screen with the `BakedManila` name,
cream/ink theme colors, and 192/512 icons; iOS gets its own `apple-touch-icon` and meta
tags in `index.html` per [`standards-docs/pwa.md`](https://github.com/paurodriguez0220/standards-docs).

**Deviation from the standard:** the standalone-install gate (blocking browser use and
directing visitors to "Add to Home Screen") is intentionally **not** implemented here.
BakedManila is a public storefront — customers need to browse the menu and check out from
a regular mobile browser tab without first installing anything; gating the whole site
behind an install prompt would cost orders. The manifest and service worker still make the
app installable for repeat customers who want a home-screen icon, but installation is
optional rather than required.

The service worker only activates in production builds (`npm run build` / `npm run
preview`) — `devOptions` is explicitly disabled (`devOptions: { enabled: false }`), so
`npm run dev` never registers a service worker and there's nothing to fight with during
local development.

## Money

All prices are integer centavos end-to-end (`priceCentavos`, `subtotalCentavos`, etc.) —
no floating-point currency math anywhere in the client. Formatting to `₱` display strings
happens only at render time, in `src/lib/money.ts`.

## Admin panel

A JWT-protected admin UI lives in this same app at **`/admin`** — orders board and product
catalog management for whoever runs the bakery, alongside the public storefront.

- **Sign in:** `/admin/login`. Dev credentials are not stored in this README — read them
  from the API's `appsettings.Development.json` (`bakedmanila-api/src/BakedManila.Api/appsettings.Development.json`,
  `Admin:Email` / `Admin:Password`).
- **Orders board** (`/admin/orders`): list orders, filter by status, advance an order
  through its status transitions (Pending → Confirmed → Ready → Completed, or Cancelled),
  and toggle payment status (Unpaid/Paid).
- **Products** (`/admin/products`): create, edit, and soft-delete menu items; toggle
  availability; upload and delete product photos.
- Session is a bearer JWT in a Zustand store that's persisted to `localStorage`
  (`bakedmanila-admin-auth`), so a refresh survives for the token's ~8-hour life instead of
  forcing a re-login every time the page reloads. This is an accepted tradeoff for a
  single-baker device rather than a shared kiosk: there's no `dangerouslySetInnerHTML`
  anywhere in this codebase, so React escapes everything it renders and the persisted token
  isn't exposed to garden-variety XSS via app-rendered content. The store still expires the
  session client-side once `expiresAtUtc` passes and purges the stale token on the next
  admin-route visit. If the device is ever shared, log out explicitly (`Logout` in the admin
  header) rather than relying on the tab closing.

**Lazy-loaded:** the admin layout, login page, orders page, and products page are all
dynamic `import()`s in `src/router.tsx`, so none of that code — or its dependencies — ships
in the storefront's main bundle. Storefront customers never download admin JS.

## Spec & plan

- API contract and domain spec: `bakedmanila-api/docs/superpowers/specs/2026-07-04-bakedmanila-design.md`
- This storefront's implementation plan: `docs/superpowers/plans/2026-07-05-bakedmanila-web-storefront.md`
- Task-by-task briefs and reports: `.superpowers/sdd/`
