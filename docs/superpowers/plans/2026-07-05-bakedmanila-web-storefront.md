# BakedManila Web Storefront Implementation Plan (Plan 3 of 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A customer can browse the menu, build a cart, place a pre-order, and look up their order — on a mobile-first, installable PWA in the Warm Signature design, against the live bakedmanila-api.

**Architecture:** New repo `bakedmanila-web` (this repo). React 19 + Vite + TypeScript strict + Tailwind CSS v4. Server state via TanStack Query; cart via Zustand persisted to localStorage; forms via react-hook-form + zod; routing via React Router v7 (library mode). One app, storefront routes only (admin panel is Plan 4). Spec: `bakedmanila-api/docs/superpowers/specs/2026-07-04-bakedmanila-design.md` §5.

**Tech Stack:** React 19, Vite (latest), TypeScript strict, Tailwind v4 (`@tailwindcss/vite`), @tanstack/react-query, zustand, react-router, react-hook-form + zod + @hookform/resolvers, @fontsource-variable/fraunces + @fontsource/inter, Vitest + RTL + user-event + jsdom, Storybook 10 (Vite builder), vite-plugin-pwa.

## Global Constraints

- TypeScript strict; no `any`, no non-null `!` unless provably safe, no `React.FC`; explicit props interfaces exported beside components; named exports; no barrel files. (code-style.md, web-components.md)
- Files kebab-case; one component per folder/file with co-located `.stories.tsx` and `.test.tsx`.
- **Money:** API speaks integer centavos. Centavos → display string ONLY via `formatPeso()` — no arithmetic on floats, cart math in integer centavos.
- Mobile-first 390×844; touch targets ≥44px (`min-h-11 min-w-11`); no hover-only states (`active:` pairs); `pb-[env(safe-area-inset-bottom)]` on fixed bottom elements; `viewport-fit=cover`.
- Every async handler: `catch` + local error state surfaced in UI, cleared on retry (web-components.md).
- RTL queries by role/label/text — never test-id unless nothing semantic fits; AAA structure.
- Design tokens (Warm Signature): `cream #FAF5EC`, `surface #FFFDF8`, `ink #141210`, `gold #B08D42`, `gold-bright #D9B65C`, `taupe #7A6A55`; display font Fraunces, UI font Inter; rounded cards 14–18px; pill buttons ink-on-cream; components never hardcode hex — Tailwind theme tokens only.
- Env vars validated at module load with actionable errors; `.env.example` committed; `.env.local` gitignored.
- **PWA without standalone gate** — documented deviation from pwa.md: the gate is for home-screen-only apps; a storefront must work in the browser. Everything else in pwa.md applies (manifest, iOS meta tags, safe areas, icon).
- Conventional Commits; commit footer `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`; commits via multiple `-m` flags; PowerShell 5.1 (no `&&`).
- API contract (Plan 1/2, do not invent): `GET /api/products` → `ProductDto[]`; `GET /api/products/{slug}`; `POST /api/orders` (PlaceOrderRequest, enums as strings, phone `^(\+63|0)9\d{9}$`, 5-orders/10-min rate limit → 429) → `OrderDto` 201; `GET /api/orders/{orderNumber}?phone=` → 200|404. Errors are RFC 7807 problem+json (`title`, `detail`, `errors` field map).

---

### Task 1: Repo scaffold — Vite, Tailwind v4 tokens, fonts, test rig, DESIGN.md

**Files:**
- Create: Vite app at repo root (`package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/index.css`), `src/test-setup.ts`, `DESIGN.md`, `.env.example`, `src/lib/env.ts`
- The repo already contains `docs/` (this plan) and is a git repo on branch `feat/storefront`.

**Interfaces:**
- Produces: running dev server; `npm test` green; Tailwind theme tokens `cream/surface/ink/gold/gold-bright/taupe`, `font-display` (Fraunces), `font-sans` (Inter); `env.apiBaseUrl` validated export.

- [ ] **Step 1: Scaffold into the existing repo** (from `C:\Users\paulo.rodriguez\Paulo\bakedmanila-web`)

```powershell
npm create vite@latest . -- --template react-ts
npm install
npm install @tailwindcss/vite tailwindcss @fontsource-variable/fraunces @fontsource/inter
npm install -D vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom @vitest/coverage-v8
```

If `npm create vite` refuses a non-empty directory, scaffold to a temp dir and move the generated files in (don't overwrite `docs/` or `.git`).

- [ ] **Step 2: Strict TS + Vite config.** Ensure `tsconfig.app.json` has `"strict": true` (Vite template default — verify). Replace `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    css: false,
  },
});
```

Add to the top of `vite.config.ts` if TS complains about `test`: `/// <reference types="vitest/config" />`

`src/test-setup.ts`:

```ts
import '@testing-library/jest-dom';
```

Add npm scripts: `"test": "vitest run", "test:watch": "vitest"`.

- [ ] **Step 3: Design tokens + fonts.** Replace `src/index.css`:

```css
@import 'tailwindcss';
@import '@fontsource-variable/fraunces';
@import '@fontsource/inter/400.css';
@import '@fontsource/inter/500.css';
@import '@fontsource/inter/600.css';

@theme {
  --color-cream: #faf5ec;
  --color-surface: #fffdf8;
  --color-ink: #141210;
  --color-gold: #b08d42;
  --color-gold-bright: #d9b65c;
  --color-taupe: #7a6a55;
  --font-display: 'Fraunces Variable', serif;
  --font-sans: 'Inter', sans-serif;
}

body {
  @apply bg-cream text-ink font-sans antialiased;
}
```

`index.html`: title `BakedManila — cookies & banana bread, made to order`, `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />`, `lang="en"`.

- [ ] **Step 4: Validated env module.** `.env.example` (committed):

```
# Base URL of bakedmanila-api (no trailing slash)
VITE_API_BASE_URL=http://localhost:5127
```

Also create `.env.local` with the same content (gitignored — verify `.gitignore` covers `*.local`).

```ts
// src/lib/env.ts
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (!apiBaseUrl) {
  throw new Error('Missing VITE_API_BASE_URL — copy .env.example to .env.local');
}

export const env = { apiBaseUrl } as const;
```

- [ ] **Step 5: Smoke test + placeholder App.** Replace `src/App.tsx` with a minimal branded shell (heading `BakedManila` in `font-display`), delete template cruft (logos, `App.css`). Write `src/app.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { App } from './App';

it('renders the brand name', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /bakedmanila/i })).toBeInTheDocument();
});
```

(Export `App` as a named export; update `main.tsx`.)

- [ ] **Step 6: DESIGN.md** — distill the Warm Signature system: token table (the six colors + usage), typography rules (Fraunces for headlines/product names/italic gold emphasis; Inter for UI/body), shape rules (rounded-2xl cards ≈16px, soft shadows `shadow-[0_2px_10px_rgba(20,18,16,0.07)]`, pill buttons ink bg/cream text), eyebrow-label pattern (small caps, tracking-widest, gold), photography rule (always on cream/surface, no decoration competing with photos), mobile rules (44px targets, safe areas).

- [ ] **Step 7: Verify + commit**

Run: `npm run build; npm test` — build clean, 1 test green.

```powershell
git add -A
git commit -m "chore: scaffold Vite React TS app with Warm Signature Tailwind tokens" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 2: Dev CORS in bakedmanila-api

**Files (OTHER REPO — `C:\Users\paulo.rodriguez\Paulo\bakedmanila-api`, work on a branch `feat/dev-cors` off master, merge when green):**
- Modify: `src/BakedManila.Api/Program.cs`

**Interfaces:**
- Produces: Development-only CORS allowing `http://localhost:5173` (Vite) for all headers/methods. Never registered outside Development (security.md: no `*` origins, no prod CORS since prod serves the SPA same-origin).

- [ ] **Step 1: Implement.** In `Program.cs`, after the auth service registrations:

```csharp
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddCors(options => options.AddPolicy("ViteDev", policy => policy
        .WithOrigins("http://localhost:5173")
        .AllowAnyHeader()
        .AllowAnyMethod()));
}
```

In the pipeline, immediately before `app.UseRateLimiter();`:

```csharp
if (app.Environment.IsDevelopment())
{
    app.UseCors("ViteDev");
}
```

- [ ] **Step 2: Verify.** `dotnet test` (63/63 still green — Testing env unaffected). Manual: start the API, then `curl -s -H "Origin: http://localhost:5173" -i http://localhost:5127/api/products | findstr Access-Control` shows `Access-Control-Allow-Origin: http://localhost:5173`. Stop the server.

- [ ] **Step 3: Commit + merge**

```powershell
git add -A
git commit -m "feat(api): allow Vite dev origin via Development-only CORS policy" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
git checkout master; git merge feat/dev-cors; git branch -d feat/dev-cors
```

---

### Task 3: Typed API client + money formatting

**Files:**
- Create: `src/api/types.ts`, `src/api/client.ts`, `src/api/products.ts`, `src/api/orders.ts`, `src/lib/money.ts`
- Test: `src/api/client.test.ts`, `src/lib/money.test.ts`

**Interfaces:**
- Produces:

```ts
// types.ts — mirrors API DTOs exactly
export interface ProductImageDto { url: string }
export interface ProductDto {
  slug: string; name: string; description: string;
  priceCentavos: number; isAvailable: boolean; images: ProductImageDto[];
}
export interface OrderItemDto { productName: string; unitPriceCentavos: number; quantity: number }
export interface OrderDto {
  orderNumber: string; status: string; preferredDate: string;
  fulfillmentType: string; subtotalCentavos: number; items: OrderItemDto[];
}
export type FulfillmentType = 'Pickup' | 'Delivery';
export type PaymentMethod = 'ManualGcash' | 'ManualBankTransfer' | 'Cod';
export interface PlaceOrderRequest {
  items: { productSlug: string; quantity: number }[];
  customerName: string; phone: string; email?: string; messengerHandle?: string;
  preferredDate: string; isRush: boolean; notes?: string;
  fulfillmentType: FulfillmentType; paymentMethod: PaymentMethod;
}
```

```ts
// client.ts
export class ApiError extends Error {
  constructor(readonly status: number, readonly title: string,
    readonly detail?: string, readonly fieldErrors?: Record<string, string[]>);
}
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T>;
// GETs base URL from env.apiBaseUrl; sets Content-Type on bodies; parses problem+json
// into ApiError (title/detail/errors); 204 → undefined as T.
```

```ts
// products.ts
export function getProducts(): Promise<ProductDto[]>;
export function getProduct(slug: string): Promise<ProductDto>;
// orders.ts
export function placeOrder(request: PlaceOrderRequest): Promise<OrderDto>;
export function lookupOrder(orderNumber: string, phone: string): Promise<OrderDto>;
```

```ts
// money.ts
export function formatPeso(centavos: number): string; // 28000 → "₱280.00" via Intl.NumberFormat en-PH/PHP
```

- [ ] **Step 1: Write failing tests**

```ts
// src/lib/money.test.ts
import { formatPeso } from './money';

it.each([
  [28000, '₱280.00'],
  [91000, '₱910.00'],
  [123456789, '₱1,234,567.89'],
  [5, '₱0.05'],
])('formats %i centavos as %s', (centavos, expected) => {
  expect(formatPeso(centavos)).toBe(expected);
});
```

```ts
// src/api/client.test.ts
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from './client';

afterEach(() => vi.restoreAllMocks());

function mockFetchOnce(status: number, body: unknown, contentType = 'application/json') {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
    body === undefined ? null : JSON.stringify(body),
    { status, headers: body === undefined ? {} : { 'Content-Type': contentType } },
  )));
}

it('returns parsed JSON on success', async () => {
  mockFetchOnce(200, [{ slug: 'classic-chip' }]);
  const result = await apiFetch<{ slug: string }[]>('/api/products');
  expect(result[0].slug).toBe('classic-chip');
});

it('throws ApiError with field errors from problem+json', async () => {
  mockFetchOnce(400, {
    title: 'Validation Failed', status: 400,
    errors: { Phone: ['Phone must be a PH mobile number, e.g. 09171234567.'] },
  }, 'application/problem+json');

  const error = await apiFetch('/api/orders', { method: 'POST', body: JSON.stringify({}) })
    .catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).status).toBe(400);
  expect((error as ApiError).fieldErrors?.Phone[0]).toMatch(/PH mobile/);
});

it('throws ApiError with title for non-JSON failures', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('oops', { status: 500 })));
  const error = await apiFetch('/api/products').catch((e: unknown) => e);
  expect((error as ApiError).status).toBe(500);
});
```

Run: `npm test` → FAIL (modules missing).

- [ ] **Step 2: Implement**

```ts
// src/lib/money.ts
const pesoFormat = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
});

export function formatPeso(centavos: number): string {
  return pesoFormat.format(centavos / 100);
}
```

```ts
// src/api/client.ts
import { env } from '../lib/env';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly title: string,
    readonly detail?: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(detail ?? title);
    this.name = 'ApiError';
  }
}

interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const problem: ProblemDetails = await response
      .json()
      .catch(() => ({}) as ProblemDetails);
    throw new ApiError(
      response.status,
      problem.title ?? `Request failed (${response.status})`,
      problem.detail,
      problem.errors,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
```

```ts
// src/api/products.ts
import { apiFetch } from './client';
import type { ProductDto } from './types';

export function getProducts(): Promise<ProductDto[]> {
  return apiFetch<ProductDto[]>('/api/products');
}

export function getProduct(slug: string): Promise<ProductDto> {
  return apiFetch<ProductDto>(`/api/products/${encodeURIComponent(slug)}`);
}
```

```ts
// src/api/orders.ts
import { apiFetch } from './client';
import type { OrderDto, PlaceOrderRequest } from './types';

export function placeOrder(request: PlaceOrderRequest): Promise<OrderDto> {
  return apiFetch<OrderDto>('/api/orders', { method: 'POST', body: JSON.stringify(request) });
}

export function lookupOrder(orderNumber: string, phone: string): Promise<OrderDto> {
  return apiFetch<OrderDto>(
    `/api/orders/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(phone)}`,
  );
}
```

(`types.ts` exactly as the Interfaces block above.)

Note: `env.ts` throws when `VITE_API_BASE_URL` is missing — Vitest loads `.env` files via Vite, and `.env.local` exists from Task 1, so tests get the value. If tests fail on env, add `VITE_API_BASE_URL=http://localhost:5127` to a committed `.env.test`.

- [ ] **Step 3: Run to green, commit**

Run: `npm test` → all green (7+).

```powershell
git add -A
git commit -m "feat(api-client): add typed client, product/order calls, peso formatting" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 4: Storybook + UI primitives (button, availability badge, quantity stepper)

**Files:**
- Create: `.storybook/` (via init), `src/components/button/button.tsx` (+ `.stories.tsx`, `.test.tsx`), `src/components/availability-badge/availability-badge.tsx` (+ stories, test), `src/components/quantity-stepper/quantity-stepper.tsx` (+ stories, test)

**Interfaces:**
- Produces:

```tsx
export interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'outline';   // primary: ink pill w/ cream text; outline: ink border
  isDisabled?: boolean;
  isLoading?: boolean;                // shows "…" state, disables
  className?: string;
}
export function Button(props: ButtonProps): JSX.Element;

export interface AvailabilityBadgeProps { isAvailable: boolean }
export function AvailabilityBadge(props: AvailabilityBadgeProps): JSX.Element | null;
// null when available; gold "Sold out this week" pill when not

export interface QuantityStepperProps {
  value: number;
  min?: number;                       // default 1
  max?: number;                       // default 20
  onChange: (value: number) => void;
  label?: string;                     // aria-label, default "Quantity"
}
export function QuantityStepper(props: QuantityStepperProps): JSX.Element;
// − / value / + ; buttons min-h-11 min-w-11; disables at bounds
```

- [ ] **Step 1: Storybook init** — `npx storybook@10 init` (Vite builder auto-detected). Import `../src/index.css` in `.storybook/preview.ts` so tokens apply. Add iPhone viewport per web-components.md:

```ts
// .storybook/preview.ts (add)
export const parameters = {
  viewport: { defaultViewport: 'mobile2' }, // 390×844-class
};
```

Delete the generated example stories folder.

- [ ] **Step 2: Failing tests** (representative — write all three files):

```tsx
// src/components/quantity-stepper/quantity-stepper.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { QuantityStepper } from './quantity-stepper';

it('increments and decrements within bounds', async () => {
  const onChange = vi.fn();
  render(<QuantityStepper value={2} onChange={onChange} />);

  await userEvent.click(screen.getByRole('button', { name: /increase/i }));
  expect(onChange).toHaveBeenLastCalledWith(3);
  await userEvent.click(screen.getByRole('button', { name: /decrease/i }));
  expect(onChange).toHaveBeenLastCalledWith(1);
});

it('disables decrease at min', () => {
  render(<QuantityStepper value={1} onChange={vi.fn()} />);
  expect(screen.getByRole('button', { name: /decrease/i })).toBeDisabled();
});
```

Button test: renders children, fires onClick, disabled when `isDisabled` or `isLoading`. Badge test: renders "sold out" text when unavailable, renders nothing when available.

- [ ] **Step 3: Implement all three components** with token classes only. Button primary: `rounded-full bg-ink text-cream px-6 min-h-11 font-medium active:bg-ink/80 disabled:opacity-50`; outline: `rounded-full border-2 border-ink text-ink px-6 min-h-11 active:bg-ink/10`. Badge: `rounded-full bg-gold-bright/20 text-gold px-3 py-1 text-xs font-semibold tracking-wide uppercase` with text `Sold out this week`. Stepper: outline circles with `−`/`+` (aria-labels "Decrease quantity"/"Increase quantity"), value in `font-display text-lg tabular-nums`, clamps to min/max.

- [ ] **Step 4: Stories** — CSF3, `Default` per component plus distinct states: Button `Primary/Outline/Loading/Disabled`; Badge `SoldOut/Available`; Stepper `Default/AtMin/AtMax` (args-driven, `fn()` from `storybook/test` for handlers).

- [ ] **Step 5: Verify + commit** — `npm test` green; `npm run build-storybook` succeeds (add script if init didn't).

```powershell
git add -A
git commit -m "feat(components): add Button, AvailabilityBadge, QuantityStepper with stories" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 5: App shell — router, providers, header, footer, error boundary

**Files:**
- Create: `src/router.tsx`, `src/pages/layout.tsx`, `src/components/site-header/site-header.tsx` (+ test), `src/components/site-footer/site-footer.tsx`, `src/components/route-error/route-error.tsx`, `src/stores/cart.ts` (+ `cart.test.ts`)
- Modify: `src/main.tsx`, `src/App.tsx` (delete — router replaces it, update/remove app.test.tsx)

**Interfaces:**
- Produces:
  - Zustand cart store (needed by header badge now, pages later):

```ts
export interface CartItem { slug: string; name: string; priceCentavos: number; quantity: number }
interface CartState {
  items: CartItem[];
  addItem(item: Omit<CartItem, 'quantity'>, quantity: number): void; // merges by slug
  setQuantity(slug: string, quantity: number): void;                  // 0 removes
  removeItem(slug: string): void;
  clear(): void;
}
export const useCartStore: UseBoundStore<StoreApi<CartState>>; // persist key 'bakedmanila-cart'
export function selectCount(state: CartState): number;          // total quantity
export function selectSubtotalCentavos(state: CartState): number;
```

  - Routes: `/` (menu), `/products/:slug`, `/cart`, `/checkout`, `/order-placed` (reads state), `/orders/lookup`, `*` → route error. Layout = header (logo home-link in `font-display`, cart link with live count badge, lookup link) + `<Outlet/>` + footer (IG handle `_baked.manila`, "Made to order in Quezon City"). `QueryClientProvider` wraps the router in `main.tsx`. Route `errorElement` = `RouteError` (friendly message + "message us on Instagram" link + back-to-menu button).
  - Page components for this task are placeholders exporting real components with headings (`MenuPage` etc. arrive in Tasks 6–9 — create minimal versions here so the router compiles; each subsequent task replaces one).

- [ ] **Step 1: Packages** — `npm install @tanstack/react-query zustand react-router`

- [ ] **Step 2: Failing cart tests**

```ts
// src/stores/cart.test.ts
import { act } from '@testing-library/react';
import { selectCount, selectSubtotalCentavos, useCartStore } from './cart';

beforeEach(() => act(() => useCartStore.getState().clear()));

const chip = { slug: 'classic-chip', name: 'Classic Chip', priceCentavos: 28000 };
const loaf = { slug: 'banana-bread', name: 'Banana Bread', priceCentavos: 35000 };

it('adds items and merges quantities by slug', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().addItem(chip, 1);
    useCartStore.getState().addItem(loaf, 1);
  });
  const { items } = useCartStore.getState();
  expect(items).toHaveLength(2);
  expect(items.find((i) => i.slug === 'classic-chip')?.quantity).toBe(3);
});

it('computes count and integer subtotal', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().addItem(loaf, 1);
  });
  expect(selectCount(useCartStore.getState())).toBe(3);
  expect(selectSubtotalCentavos(useCartStore.getState())).toBe(28000 * 2 + 35000);
});

it('setQuantity(0) removes the line', () => {
  act(() => {
    useCartStore.getState().addItem(chip, 2);
    useCartStore.getState().setQuantity('classic-chip', 0);
  });
  expect(useCartStore.getState().items).toHaveLength(0);
});
```

Header test: renders cart link with count from store (seed store, assert `getByRole('link', { name: /cart/i })` text contains count).

- [ ] **Step 3: Implement** cart store (zustand `persist` middleware, localStorage, key `bakedmanila-cart`, version 1), header (sticky top, cream/90 backdrop-blur, logo `BakedManila` in Fraunces, right side: `Find my order` link + `Cart (n)` pill — pill only shows count > 0 as `bg-ink text-cream rounded-full px-3`), footer, route error, router + layout, `main.tsx` with `QueryClientProvider` + `RouterProvider`. Placeholder pages: one file per page under `src/pages/storefront/` with real names/exports and an `h1`.

- [ ] **Step 4: Verify + commit** — `npm test` green; `npm run dev` renders shell with nav working.

```powershell
git add -A
git commit -m "feat(shell): add router, layout, cart store, header with live count" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 6: Menu page (product grid)

**Files:**
- Create: `src/components/product-card/product-card.tsx` (+ stories, test), `src/components/page-state/page-state.tsx` (loading/error/empty presentational block)
- Modify: `src/pages/storefront/menu-page.tsx` (+ `menu-page.test.tsx`)

**Interfaces:**
- Produces:

```tsx
export interface ProductCardProps {
  product: ProductDto;              // card shows first image (or cream placeholder w/ 🍪), name (font-display), formatPeso price, AvailabilityBadge
}
export function ProductCard(props: ProductCardProps): JSX.Element; // whole card links to /products/{slug}

export interface PageStateProps {
  variant: 'loading' | 'error' | 'empty';
  message?: string;
  onRetry?: () => void;             // error variant shows retry Button
}
export function PageState(props: PageStateProps): JSX.Element;
```

  - `MenuPage`: eyebrow `THIS WEEK'S MENU` (gold, tracking-widest, uppercase, text-xs), `h1` `Baked in small batches, gone by Sunday` (`font-display`, italic gold on "gone by Sunday"), then `useQuery({ queryKey: ['products'], queryFn: getProducts })` → responsive grid (`grid-cols-2 gap-4 sm:grid-cols-3`), `PageState` for loading/error(retry = refetch)/empty ("Nothing in the oven right now — check back Monday!").

- [ ] **Step 1: Failing tests.** ProductCard: renders name, formatted price, image alt = product name, sold-out badge when unavailable, link href `/products/classic-chip`. MenuPage: with a `QueryClientProvider` + `MemoryRouter` and `vi.mock('../../api/products')` — shows loading state, then products render; error path shows retry.

- [ ] **Step 2: Implement.** Card: `bg-surface rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(20,18,16,0.07)] active:scale-[0.99]`; image `aspect-square object-cover w-full`; body: name + `text-gold font-semibold` price. Unavailable products still render (dimmed image `opacity-60` + badge) — the API returns available-only on the list endpoint today, but the card must handle both for the detail page reuse.

- [ ] **Step 3: Stories** — ProductCard `Default/SoldOut/NoImage`; PageState `Loading/ErrorWithRetry/Empty`.

- [ ] **Step 4: Verify + commit** — `npm test` green.

```powershell
git add -A
git commit -m "feat(menu): add product grid with query states and ProductCard" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 7: Product detail page

**Files:**
- Modify: `src/pages/storefront/product-page.tsx` (+ `product-page.test.tsx`)

**Interfaces:**
- Consumes: `getProduct(slug)`, `QuantityStepper`, `Button`, `AvailabilityBadge`, `useCartStore`, `formatPeso`.
- Produces: `/products/:slug` — image (first, full-width rounded), name (`font-display text-3xl`), price, description (`text-taupe`), then: available → stepper (default 1) + `Add to cart — {formatPeso(price × qty)}` Button which `addItem` + navigates to `/cart`; unavailable → badge + disabled button `Sold out this week`. 404 from API → `PageState` error with "This bake isn't on the menu" + back-to-menu.

- [ ] **Step 1: Failing tests** — mock `getProduct`: renders name/price/description; stepper changes button total; add-to-cart puts item+qty in store and navigates (assert store state; navigation via `MemoryRouter` + location probe); sold-out renders disabled button; ApiError 404 renders the not-found message.

- [ ] **Step 2: Implement** with `useQuery({ queryKey: ['product', slug], queryFn: () => getProduct(slug) })`, local `quantity` state, async-safe add handler (sync store op — no catch needed; keep navigation after).

- [ ] **Step 3: Verify + commit**

```powershell
git add -A
git commit -m "feat(product): add product detail page with add-to-cart" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 8: Cart page

**Files:**
- Create: `src/components/cart-line/cart-line.tsx` (+ test, stories)
- Modify: `src/pages/storefront/cart-page.tsx` (+ `cart-page.test.tsx`)

**Interfaces:**
- Produces:

```tsx
export interface CartLineProps {
  item: CartItem;
  onQuantityChange: (slug: string, quantity: number) => void;
  onRemove: (slug: string) => void;
}
export function CartLine(props: CartLineProps): JSX.Element;
// name + unit price, QuantityStepper, line total, remove button (aria-label "Remove {name}")
```

  - `CartPage`: empty → friendly empty state + `Browse the menu` Button; otherwise lines, subtotal row (`font-display`, formatPeso), note `Delivery is arranged after you order — we'll message you.` (`text-taupe text-sm`), sticky bottom `Checkout` Button (safe-area padding), wired to `/checkout`.

- [ ] **Step 1: Failing tests** — CartLine: stepper calls onQuantityChange with (slug, n); remove calls onRemove. CartPage: seeded store renders lines + correct subtotal; empty store renders empty state; quantity change updates subtotal.

- [ ] **Step 2–3: Implement, stories (`Default/Empty` page-level not needed — CartLine `Default/LongName`), verify, commit**

```powershell
git add -A
git commit -m "feat(cart): add cart page with line editing and subtotal" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 9: Checkout, order-placed, and lookup pages

**Files:**
- Create: `src/lib/checkout-schema.ts` (+ test)
- Modify: `src/pages/storefront/checkout-page.tsx` (+ test), `src/pages/storefront/order-placed-page.tsx`, `src/pages/storefront/order-lookup-page.tsx` (+ test)

**Interfaces:**
- Produces:

```ts
// checkout-schema.ts — zod, mirrors API validation
export const checkoutSchema = z.object({
  customerName: z.string().trim().min(1, 'Your name is required').max(100),
  phone: z.string().regex(/^(\+63|0)9\d{9}$/, 'PH mobile number, e.g. 09171234567'),
  email: z.string().email('Invalid email').max(256).optional().or(z.literal('')),
  messengerHandle: z.string().max(100).optional(),
  preferredDate: z.string().refine((d) => d >= todayIsoDate(), 'Pick today or a future date'),
  isRush: z.boolean(),
  notes: z.string().max(1000).optional(),
  fulfillmentType: z.enum(['Pickup', 'Delivery']),
  paymentMethod: z.enum(['ManualGcash', 'ManualBankTransfer', 'Cod']),
});
export type CheckoutForm = z.infer<typeof checkoutSchema>;
export function todayIsoDate(): string; // local date as yyyy-MM-dd
```

  - `CheckoutPage`: guard — empty cart redirects to `/cart`. react-hook-form + zodResolver; fields: name, phone, email (labeled optional), messenger (optional), preferred date (`<input type="date" min={todayIsoDate()}>`), fulfillment radio (Pickup/Delivery — Delivery shows taupe helper "We'll arrange the courier with you after ordering"), payment radio (GCash / Bank transfer / Cash on delivery→pickup label "Cash"), rush checkbox (+ notes textarea always visible, placeholder mentions rush details/delivery area). Order summary (read-only lines + subtotal). Submit: `placeOrder` mapping cart+form (empty email/messenger/notes → undefined), on success `clear()` cart and navigate to `/order-placed` with the `OrderDto` in router state; on `ApiError` keep cart, surface `submitError` (field errors joined; 429 → "Please wait a few minutes — too many orders from this connection"), clear error on retry (web-components.md pattern).
  - `OrderPlacedPage`: reads `location.state.order` (missing → redirect `/`); shows big `font-display` thank-you, order number in a gold-bordered card, items + total, `We'll message you on {phone} to confirm payment (GCash) and timing.`, link to lookup.
  - `OrderLookupPage`: two inputs (order number, phone) + submit → `lookupOrder`; renders status timeline (Pending→Confirmed→Ready→Completed as steps, gold fill up to current; Cancelled shows distinct state), items, total; 404 → inline error "No order found with that number and phone."

- [ ] **Step 1: Failing tests** — schema unit tests (valid sample passes; bad phone, past date, missing name fail with messages). CheckoutPage: renders all fields; invalid phone shows message and does NOT call placeOrder; valid submit calls placeOrder with slug/qty payload from seeded cart and clears the cart (mock `placeOrder` resolve); ApiError shows error and keeps cart. Lookup: 404 path shows error; success renders order number + status.

- [ ] **Step 2: Implement.** `npm install react-hook-form zod @hookform/resolvers`. Labels wired via `htmlFor`; every input `min-h-11`; radio groups as `fieldset/legend`. Submit button uses `isLoading` while pending.

- [ ] **Step 3: Verify + commit** — full `npm test` green.

```powershell
git add -A
git commit -m "feat(checkout): add checkout flow, confirmation, and order lookup" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 10: PWA, README, end-to-end verification

**Files:**
- Create: `public/icons/apple-touch-icon.png` (180×180), `public/icons/icon-192.png`, `public/icons/icon-512.png`, `README.md`
- Modify: `vite.config.ts`, `index.html`

**Interfaces:**
- Produces: installable PWA per pwa.md minus the standalone gate (deviation documented in README): manifest (name `BakedManila`, short_name `BakedManila`, `start_url: '/'`, `base: '/'`, `display: 'standalone'`, `background_color: '#FAF5EC'`, `theme_color: '#141210'`, 192/512 icons), `registerType: 'autoUpdate'`, iOS meta tags (apple-touch-icon, `apple-mobile-web-app-capable`, title, status-bar `default`), theme-color meta.

- [ ] **Step 1: Icons.** Generate with PowerShell System.Drawing: square PNGs, cream `#FAF5EC` background, ink `#141210` filled circle inset, `BM` in gold-bright — script it at the three sizes (180/192/512), no rounded corners (iOS masks itself).

- [ ] **Step 2: PWA config.** `npm install -D vite-plugin-pwa`; add `VitePWA({...})` per pwa.md with the values above; add iOS meta tags + manifest link to `index.html`. Verify `npm run build` emits `manifest.webmanifest` + service worker; `npm test` still green.

- [ ] **Step 3: README.md** — what it is, screenshot placeholder, run instructions (`.env.local` from `.env.example`, API must run on 5127, `npm run dev`), test/storybook commands, design-system pointer to DESIGN.md, PWA note incl. the no-gate deviation rationale, spec/plan pointers to bakedmanila-api docs.

- [ ] **Step 4: End-to-end verification (mandatory, capture transcript in report):** start bakedmanila-api (background, port 5127) and `npm run dev` (background, 5173). Then with a browser-driving tool or curl where sufficient: menu renders seeded products (fetch `http://localhost:5173` + confirm the API call path via `curl http://localhost:5127/api/products`); place an order through the API contract exactly as the UI would (`POST /api/orders` with a body produced by the checkout mapping) and confirm 201; verify the Vite proxy-free CORS path works (`curl -H "Origin: http://localhost:5173" -i http://localhost:5127/api/products` shows the CORS header). Stop both servers.

- [ ] **Step 5: Full suite + commit**

```powershell
npm run build; npm test
git add -A
git commit -m "feat(pwa): add installable manifest, icons, and README" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

## Plan Self-Review Notes

- Spec §5 coverage: storefront routes ✔ (T5–T9), cart persistence ✔ (T5), centavos-only money ✔ (T3, global constraint), Warm Signature tokens + DESIGN.md ✔ (T1), Storybook + Vitest per web-components.md ✔ (T4+), PWA ✔ (T10, gate deviation documented), mobile-first rules ✔ (global constraints). Admin UI deliberately absent (Plan 4).
- Cross-repo dependency: T2 (CORS) lives in bakedmanila-api and must land before T10's end-to-end check; it's independent of T3–T9.
- Type consistency: `CartItem`/`useCartStore` (T5) consumed in T7–T9; `ProductCard` (T6) standalone; `checkoutSchema` field names match `PlaceOrderRequest` (T3) except mapping of empty optionals, handled in T9's submit mapping.
- Placeholder scan: T5 creates placeholder pages by design — each is replaced by a named later task (6, 7, 8, 9); none survive the plan.
