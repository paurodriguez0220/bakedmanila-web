# BakedManila Web Admin Panel Implementation Plan (Plan 4 of 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The baker logs in at `/admin`, works the order board (status + payment), and manages products and photos — on the same mobile-first app, behind a route guard.

**Architecture:** Extends bakedmanila-web. `/admin/*` routes are lazy-loaded (customers never download admin code). JWT from `POST /api/auth/login` lives in a persisted Zustand auth store; an authed fetch wrapper adds the Bearer header and force-logs-out on 401. TanStack Query for all admin data with `['admin', …]` keys and invalidation after mutations. Product add/edit follows the **Dual-Mode Modal pattern from web-components.md** (single component, `initialValues` switches mode, inline delete confirmation). Spec §5/§4 (admin endpoints): `bakedmanila-api/docs/superpowers/specs/2026-07-04-bakedmanila-design.md`.

**Tech Stack:** Existing stack (React 19, TS strict, Tailwind v4 tokens, TanStack Query, Zustand, RHF+zod, Vitest+RTL, Storybook 10). No new runtime deps.

## Global Constraints

Everything from Plan 3's Global Constraints binds (strict TS, kebab-case one-component-per-folder with stories+tests, token classes only, 44px targets, async-handler catch+surface+clear rules, centavos-only money, Conventional Commits with the Fable footer, multiple `-m` flags, PowerShell 5.1 no `&&`). Plus:

- Admin API contract (Plan 2, verified — do not invent): `POST /api/auth/login {email,password}` → `{token, expiresAtUtc}` | 401; `GET /api/admin/orders?status=&from=&to=`; `PATCH /api/admin/orders/{id}/status {status}` (409 invalid transition); `PATCH /api/admin/orders/{id}/payment {paymentStatus}`; `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/{id}`; `POST /api/admin/products/{id}/images` (multipart `file`, jpeg/png/webp ≤5MB); `DELETE /api/admin/products/{id}/images/{imageId}`. All errors RFC 7807.
- Valid status transitions (mirror the domain, don't guess): Pending→Confirmed|Cancelled; Confirmed→Ready|Cancelled; Ready→Completed|Cancelled; Completed/Cancelled terminal.
- Auth store persisted as `bakedmanila-admin-auth`; guard treats token expired-or-absent as logged out; 401 from any admin call → logout + redirect to `/admin/login`.
- Dev admin credentials for manual verification: `admin@bakedmanila.local` / `DevAdmin!2026` (API appsettings.Development.json).
- Admin UI may display int IDs (authenticated surface).
- Accessibility upgrades from Plan 3's review are IN SCOPE (Task 3): `aria-busy` on loading Button, `aria-describedby`/`aria-invalid` on checkout fields, stories for SiteHeader/SiteFooter/RouteError, true 404 page.

---

### Task 1: API — expose image IDs on AdminProductDto

**Files (API REPO — `C:\Users\paulo.rodriguez\Paulo\bakedmanila-api`, branch `feat/admin-image-ids` off master, merge when green):**
- Modify: `src/BakedManila.Api/Dtos/AdminProductDto.cs`, `tests/BakedManila.Core.Tests/Api/AdminProductImagesEndpointTests.cs`

**Interfaces:**
- Produces: `AdminProductDto.Images` becomes `IReadOnlyList<ProductImageAdminDto>` (the existing `(int Id, string Url, int SortOrder)` record) instead of `ProductImageDto` — the admin UI needs `Id` to call the image DELETE endpoint. Public `ProductDto` unchanged.

- [ ] **Step 1: Failing test.** In `AdminProductImagesEndpointTests.Upload_StoresFile_CreatesRow_AndServesUrl`, extend the final assertion: the admin product's image must expose a positive `Id` and its `SortOrder`:

```csharp
var adminImage = admin!.Single(p => p.Id == _productId).Images.Single();
Assert.True(adminImage.Id > 0);
Assert.Equal(1, adminImage.SortOrder);
```

Run: `dotnet test --filter AdminProductImagesEndpointTests` → FAIL (compile: `ProductImageDto` has no `Id`).

- [ ] **Step 2: Implement.** In `AdminProductDto`: change `IReadOnlyList<ProductImageDto> Images` → `IReadOnlyList<ProductImageAdminDto> Images`; in `FromEntity` map `new ProductImageAdminDto(i.Id, $"{imageBaseUrl}/{i.BlobName}", i.SortOrder)`.

- [ ] **Step 3: Full suite** — `dotnet test` → 63/63 green.

- [ ] **Step 4: Commit + merge**

```powershell
git add -A
git commit -m "feat(admin): expose image ids and sort order on AdminProductDto" -m "Admin UI needs image ids to call the image delete endpoint." -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
git checkout master; git merge feat/admin-image-ids; git branch -d feat/admin-image-ids
```

---

### Task 2: Admin API client + auth store

**Files (web repo, branch `feat/admin-panel`):**
- Create: `src/api/admin-types.ts`, `src/api/auth.ts`, `src/api/admin.ts`, `src/stores/admin-auth.ts`
- Test: `src/stores/admin-auth.test.ts`, `src/api/admin.test.ts`

**Interfaces:**
- Produces:

```ts
// admin-types.ts
export type OrderStatus = 'Pending' | 'Confirmed' | 'Ready' | 'Completed' | 'Cancelled';
export type PaymentStatus = 'Unpaid' | 'Paid';
export interface AdminOrderDto {
  id: number; orderNumber: string; status: OrderStatus; customerName: string;
  phone: string; email?: string; messengerHandle?: string; preferredDate: string;
  isRush: boolean; notes?: string; fulfillmentType: string; paymentMethod: string;
  paymentStatus: PaymentStatus; subtotalCentavos: number; createdAt: string;
  items: OrderItemDto[];   // reuse from ./types
}
export interface AdminProductImage { id: number; url: string; sortOrder: number }
export interface AdminProductDto {
  id: number; slug: string; name: string; description: string; priceCentavos: number;
  isAvailable: boolean; sortOrder: number; createdAt: string; updatedAt: string;
  images: AdminProductImage[];
}
export interface SaveProductRequest {
  name: string; slug: string; description?: string;
  priceCentavos: number; isAvailable: boolean; sortOrder: number;
}
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Ready', 'Cancelled'],
  Ready: ['Completed', 'Cancelled'], Completed: [], Cancelled: [],
};
```

```ts
// stores/admin-auth.ts — zustand persist 'bakedmanila-admin-auth'
interface AdminAuthState {
  token?: string; expiresAtUtc?: string; email?: string;
  setSession(token: string, expiresAtUtc: string, email: string): void;
  logout(): void;
}
export const useAdminAuthStore: …;
export function selectIsAuthenticated(state: AdminAuthState): boolean; // token present AND expiresAtUtc > now
```

```ts
// api/auth.ts
export function login(email: string, password: string): Promise<{ token: string; expiresAtUtc: string }>;

// api/admin.ts — every call uses authFetch<T> which injects the Bearer token from the store,
// and on ApiError 401 calls useAdminAuthStore.getState().logout() before rethrowing.
export function getAdminOrders(filters: { status?: OrderStatus; from?: string; to?: string }): Promise<AdminOrderDto[]>;
export function updateOrderStatus(id: number, status: OrderStatus): Promise<AdminOrderDto>;
export function updateOrderPayment(id: number, paymentStatus: PaymentStatus): Promise<AdminOrderDto>;
export function getAdminProducts(): Promise<AdminProductDto[]>;
export function createProduct(request: SaveProductRequest): Promise<AdminProductDto>;
export function updateProduct(id: number, request: SaveProductRequest): Promise<AdminProductDto>;
export function deleteProduct(id: number): Promise<void>;
export function uploadProductImage(id: number, file: File): Promise<AdminProductImage>;   // multipart 'file' — do NOT set Content-Type manually (browser sets boundary)
export function deleteProductImage(productId: number, imageId: number): Promise<void>;
```

- [ ] **Step 1: Failing tests.** Auth store: setSession/isAuthenticated true, expired `expiresAtUtc` → false, logout clears. admin.test.ts (mock fetch like client.test.ts): authFetch adds `Authorization: Bearer …` header; 401 response → store logged out + ApiError thrown; `getAdminOrders({status:'Pending'})` builds `?status=Pending` (and omits empty filters); `uploadProductImage` sends FormData without a manual Content-Type header.

- [ ] **Step 2: Implement.** `authFetch` lives in admin.ts (not exported beyond it), composes `apiFetch` — build headers `{ Authorization: Bearer ${token} }`; catch ApiError, if 401 logout then rethrow. Query-string building via `URLSearchParams` (append only non-empty). Upload uses `apiFetch` with `body: formData` — ensure `apiFetch` only sets JSON Content-Type when body is a string (adjust the condition: `typeof init?.body === 'string'` — small approved change to client.ts, keep existing tests green).

- [ ] **Step 3: Green + commit** — `npm test` (70 + ~8 new), `npm run build` clean.

```powershell
git add -A
git commit -m "feat(admin-api): add auth store and authed admin client" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 3: Accessibility + shell fast-follows (Plan 3 review debt)

**Files:**
- Modify: `src/components/button/button.tsx` (+test), `src/pages/storefront/checkout-page.tsx` (+test additions), `src/router.tsx`
- Create: `src/components/site-header/site-header.stories.tsx`, `src/components/site-footer/site-footer.stories.tsx`, `src/components/route-error/route-error.stories.tsx`, `src/pages/not-found-page.tsx` (+test)

**Interfaces:**
- Produces: Button gains `aria-busy={isLoading}` and keeps its accessible name while loading (spinner glyph + visually-hidden original label, or keep label text and append "…"). Checkout field errors get `id` + `aria-describedby` on the input + `aria-invalid` when errored (name, phone, email, date at minimum). `*` route renders a real `NotFoundPage` (404 headline "This page isn't on the menu", back-to-menu Button) instead of RouteError. Default stories for the three shell components.

- [ ] **Step 1: Failing tests** — Button: `aria-busy` true and accessible name preserved when loading. Checkout: invalid phone → input has `aria-invalid="true"` and its `aria-describedby` points at the visible error text. NotFound: renders 404 copy + menu link at an unknown route.
- [ ] **Step 2: Implement + stories; full suite green; commit**

```powershell
git add -A
git commit -m "fix(a11y): busy buttons, described field errors, true 404, shell stories" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 4: Admin shell — lazy routes, guard, login page

**Files:**
- Create: `src/pages/admin/admin-layout.tsx` (+test), `src/pages/admin/admin-login-page.tsx` (+test), `src/pages/admin/admin-orders-page.tsx` + `src/pages/admin/admin-products-page.tsx` (placeholders, replaced by Tasks 5–6)
- Modify: `src/router.tsx`

**Interfaces:**
- Produces:
  - Router: `/admin` subtree via `React.lazy` imports inside the existing router config; paths: `/admin/login` (public), `/admin` (layout guard) with index → redirect `/admin/orders`, `/admin/orders`, `/admin/products`.
  - `AdminLayout`: if `!selectIsAuthenticated` → `<Navigate to="/admin/login" replace />`; else renders top bar (brand "BakedManila — Admin" in font-display, nav links Orders / Products with active styling via NavLink, Logout button → `logout()` + navigate to `/admin/login`) + `<Outlet/>`; ink-on-cream inversion for the admin bar (`bg-ink text-cream`) so admin is visually distinct from the storefront.
  - `AdminLoginPage`: email+password form (RHF+zod: email valid, password min 1), submit → `login()` → `setSession` → navigate `/admin/orders`; ApiError 401 → "Wrong email or password."; 429 → "Too many attempts — wait a few minutes."; async-handler rules apply; already-authenticated visitor → redirect `/admin/orders`.

- [ ] **Step 1: Failing tests** — guard redirects unauthenticated to login (MemoryRouter at /admin/orders + probe); login success stores session and navigates (mock `login`); 401 shows exact copy and no session; authed visit to /admin/login redirects to orders.
- [ ] **Step 2: Implement; full suite green;** verify code-splitting: `npm run build` output shows a separate chunk for admin pages (name it via `/* webpackChunkName */`-equivalent — Vite does this automatically for lazy imports; confirm in the build output and note in report).
- [ ] **Step 3: Commit**

```powershell
git add -A
git commit -m "feat(admin): add lazy admin shell with auth guard and login" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 5: Orders board

**Files:**
- Create: `src/components/admin-order-card/admin-order-card.tsx` (+stories +test), `src/components/status-chip/status-chip.tsx` (+stories)
- Modify: `src/pages/admin/admin-orders-page.tsx` (+test)

**Interfaces:**
- Produces:

```tsx
export interface StatusChipProps { status: OrderStatus }   // Pending taupe, Confirmed gold, Ready gold-bright, Completed ink, Cancelled red-700 outline
export interface AdminOrderCardProps {
  order: AdminOrderDto;
  onAdvance: (id: number, status: OrderStatus) => void;    // buttons rendered from NEXT_STATUSES[order.status]
  onTogglePayment: (id: number, next: PaymentStatus) => void;
  isMutating?: boolean;                                     // disables action buttons
}
```

  - Card content: order number + StatusChip + rush flag (`[RUSH]` gold-bright badge) header; customer name; phone as `tel:` link; preferred date; fulfillment; items summary (`2× Classic Chip`); subtotal (formatPeso); notes (collapsed `<details>` when present); payment row (`Unpaid`/`Paid` + toggle button "Mark paid"/"Mark unpaid"); action buttons per `NEXT_STATUSES` (Cancelled action styled outline, terminal states show none).
  - `AdminOrdersPage`: status filter chips (All + the five statuses) → `useQuery(['admin','orders',filters])`; mutations via `useMutation` calling `updateOrderStatus`/`updateOrderPayment`, on success invalidate `['admin','orders']`, on ApiError surface a page-level error banner (`role="alert"`, cleared on next action); PageState loading/error/empty ("No orders yet — share the site!").

- [ ] **Step 1: Failing tests** — card renders customer/phone-link/items/actions-per-status (Pending shows Confirm+Cancel; Completed shows none); advance click calls onAdvance with next status; page: mocked admin api → orders render, filter chip refetches with status param, advance mutation invalidates and rerenders, 409 ApiError surfaces banner.
- [ ] **Step 2: Implement; green; commit**

```powershell
git add -A
git commit -m "feat(admin): add orders board with status flow and payment toggle" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 6: Products management — list + dual-mode modal

**Files:**
- Create: `src/components/product-form-modal/product-form-modal.tsx` (+stories +test), `src/lib/product-schema.ts` (+test)
- Modify: `src/pages/admin/admin-products-page.tsx` (+test)

**Interfaces:**
- Produces:

```ts
// product-schema.ts — zod
export const productSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase letters, digits, single hyphens'),
  description: z.string().max(2000).optional(),
  priceCentavos: z.number().int().min(1).max(100_000_000),
  isAvailable: z.boolean(),
  sortOrder: z.number().int().min(0),
});
export function slugify(name: string): string;  // "Ube Crinkles!" → "ube-crinkles"
```

```tsx
// Dual-Mode Modal per web-components.md — follow that standard's rules EXACTLY:
export interface ProductFormInitialValues extends SaveProductRequest { id: number }
export interface ProductFormModalProps {
  onSave: (values: SaveProductRequest) => Promise<void>;
  onClose: () => void;
  initialValues?: ProductFormInitialValues;          // absent = add mode
  onDelete?: (id: number) => Promise<void>;          // absent = no delete button
}
```

  - Standard's rules that bind: `isEditMode = !!initialValues` drives title ("Add product"/"Edit product"), submit label, delete-button presence; form state initialized from `initialValues` in `useState`/RHF `defaultValues` (NOT a post-mount effect); delete requires inline confirm ("Delete product" → "Cancel / Yes, delete" pair, never a separate screen); successful save/delete calls `onClose()` — no manual reset. Price entered in PESOS in the UI (`₱` prefixed number input, step 0.01) and converted to centavos in the submit mapping (`Math.round(value * 100)` — display/input boundary only). Name field onBlur auto-fills slug via `slugify` only in add mode when slug untouched. Async-handler rules (submitError surfaced, cleared on retry; 409 duplicate slug → field-level message on slug).
  - `AdminProductsPage`: table/cards of products (thumbnail, name, price, availability toggle switch calling `updateProduct` with flipped `isAvailable`, sort order); "Add product" button; edit per row; mutations invalidate `['admin','products']`.
  - Stories (standard mandates 4 minimum): `Default` (add), `EditMode`, `EditWithDelete`, `ConfirmDelete` (play fn clicks delete).

- [ ] **Step 1: Failing tests** — schema + slugify cases; modal: add mode empty + title, edit mode pre-filled without flicker, inline delete confirm flow calls onDelete then onClose, save maps pesos→centavos and calls onSave then onClose, 409 shows slug error and does NOT close; page: list renders, availability toggle calls updateProduct, add button opens modal.
- [ ] **Step 2: Implement; green; commit**

```powershell
git add -A
git commit -m "feat(admin): add products page with dual-mode product modal" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 7: Product photo management

**Files:**
- Create: `src/components/product-image-manager/product-image-manager.tsx` (+stories +test)
- Modify: `src/components/product-form-modal/product-form-modal.tsx` (embed manager in edit mode only), `src/pages/admin/admin-products-page.tsx` (pass images through)

**Interfaces:**
- Produces:

```tsx
export interface ProductImageManagerProps {
  productId: number;
  images: AdminProductImage[];
  onUpload: (file: File) => Promise<void>;    // page-level wiring calls uploadProductImage + invalidates
  onDelete: (imageId: number) => Promise<void>;
}
```

  - Renders thumbnails grid with per-image delete (inline confirm ✕ → "Delete?" yes/no, 44px targets), plus an upload tile (`<input type="file" accept="image/jpeg,image/png,image/webp">` behind a styled label). Client-side pre-checks: type in the accept list and size ≤5MB → local error message without calling the API (mirrors server rules; still handle server 422 via async rules). Busy state during upload (aria-busy tile). Edit-mode only (add mode shows "Save the product first to add photos").

- [ ] **Step 1: Failing tests** — renders thumbnails + delete confirm flow; upload calls onUpload with the file; oversize file (6MB fake File) shows local error and does NOT call onUpload; wrong type likewise.
- [ ] **Step 2: Implement; green; commit**

```powershell
git add -A
git commit -m "feat(admin): add product image upload and delete" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 8: README, e2e verification, wrap

**Files:**
- Modify: `README.md`

- [ ] **Step 1: README** — add Admin panel section: URL `/admin`, dev credentials pointer (API's appsettings.Development.json — never write the actual password in this README), features list, note that admin chunks are lazy-loaded.
- [ ] **Step 2: End-to-end verification (transcript in report).** API on :5127 (controller-owned, running — do NOT start/stop) + `npm run dev` (start and stop yourself). Drive with a browser tool or targeted curl equivalents: login via `/api/auth/login` (dev creds); create a product through the exact `SaveProductRequest` the modal maps; upload a small generated JPEG; verify it appears in `GET /api/products` (public) with URL serving 200; place a storefront order; advance it Pending→Confirmed via the exact PATCH the board issues; confirm the invalidated query shape. Then `npm run build` + full `npm test` — all green.
- [ ] **Step 3: Commit**

```powershell
git add -A
git commit -m "docs(admin): document admin panel; verify end-to-end flows" -m "Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

## Plan Self-Review Notes

- Spec coverage (admin slice): login/JWT ✔ (T2/T4), order list+status+payment ✔ (T5), product CRUD + soft delete ✔ (T6), image upload/delete ✔ (T7 + T1 API gap fix), dual-mode modal per web-components.md ✔ (T6), a11y debt ✔ (T3). Deliberately out: pagination (API has none; bakery volume), order search, multi-admin.
- Cross-repo: T1 (API image ids) must land before T7's UI can delete pre-existing images; T1 is first.
- Type consistency: `AdminProductImage` (T2) matches T1's `ProductImageAdminDto` (id/url/sortOrder); `NEXT_STATUSES` (T2) mirrors the API's transition matrix and drives T5's buttons; `SaveProductRequest` (T2) field names match the API PascalCase→camelCase JSON binding used throughout.
- Placeholder scan: T4 creates two placeholder admin pages, both replaced (T5, T6); none survive.
