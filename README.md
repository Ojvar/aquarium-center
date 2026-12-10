# AquaForge – Aquarium Builder & Store

A commercial-grade MVP that combines a **3D aquarium builder**, an **e-commerce store**, **customer accounts and order tracking**, an **admin dashboard** and a **community gallery**, in **English, Persian, Arabic and German** (RTL for fa/ar).

Stack: Quasar 2 (Vue 3 + TypeScript, strict, no `any`), Pinia, vue-router, Three.js, vue-i18n, Vitest.

## Quick start

```bash
npm ci               # also runs `quasar prepare`
npm run dev          # http://localhost:9000
npm run typecheck    # vue-tsc --noEmit
npm run lint         # ESLint (type-checked rules)
npm test             # Vitest unit tests
npm run build        # production build -> dist/spa
python3 -m http.server 8080 -d dist/spa   # or any static file server
```

Requires Node 22.12+.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@aquarium.demo | Admin#2026 |
| Customer | demo@aquarium.demo | Demo#2026 |
| Customer | sara@aquarium.demo / omid@aquarium.demo / lena@aquarium.demo | Sara#2026 / Omid#2026 / Lena#2026 |

The login page has one-click "fill" buttons. Admins can restore all demo data from **Admin → Overview → Reset demo data**.

Test cards (mock card provider): `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined (any future expiry, any 3-digit CVC). Cash on delivery is also available.

## Features

**Builder** (`/builder`)
- Real-time 3D tank: drag & drop from the library, select, move, rotate, resize, duplicate, delete, grid snap and animated fish and plants.
- Undo/redo (toolbar, Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z). Overlap detection: solid items that collide are outlined in red and a warning chip is shown.
- 5 tank sizes plus custom dimensions, 4 tank styles (classic, rimless, oak, white), substrates, backgrounds, lighting presets and water presets.
- One-click themes (Nature, Dutch, Reef, Minimal, Jungle), a random design generator, and a before/after comparison slider.
- Live bill of materials, design total and estimated setup cost (design plus essential equipment). Recommended compatible products (filter, heater, light, conditioner, salt and more) can be added to the design or the cart.
- Save, save as, duplicate, share link (the design is encoded in the URL), submit to the gallery, and add the whole design to the cart.
- Deep links: `?theme=reef`, `?random=1`, `?d=<share code>`, `?gallery=<id>&remix=1`, `?design=<id>`, `?add=<productId>`.

**Store**: one shared catalog of 44 products, including store-only food and care items. It has categories, search, filters (water type, price, stock, sale, tags), sorting, product pages with specs, stock and related products, 3D-rendered product photos (or uploaded images), and a cart with quantities, stock checks, discounts and free shipping over a threshold. Checkout creates an order. Payments go through the `PaymentProvider` interface (`src/services/payment.ts`) with mock COD and card providers.

**Customers**: register, log in, profile and default address, password change, saved designs, order history with a status timeline, cancelling a pending or confirmed order, a wishlist, and gallery submissions with their review status.

**Admin** (`/admin`, admin role only)
- Overview: orders, revenue, average order, open orders, customers, a 14-day revenue chart, orders by status, recent orders, best sellers and low-stock alerts.
- Products: list, search, inline stock edit, enable/disable, create, edit and delete. The editor covers translations, price, discount, stock, images (uploaded and compressed to data URLs, size-limited), tags, specs and 3D properties (shape, colours, default size, placement, animation, model URL), with a live 3D preview.
- Categories and tags: rename and delete tags.
- Orders: search and filter, customer details, status changes that follow the state machine (Pending → Confirmed → Processing → Shipped → Delivered, or Cancelled), notes visible to the customer, internal notes, and full history.
- Gallery: approve or reject submissions (with a reason), feature or unfeature, edit, delete, and publish official designs.

**Gallery**: Official and Community tabs, 3D thumbnails, estimated price, likes, a read-only 3D viewer, open in builder, remix, and add all to cart.

**Inventory and pricing consistency**: prices are always recomputed from the catalog when an order is placed. Each order line keeps a snapshot of the product name and price. Stock is reserved when an order is created and restored when it is cancelled, and overselling is rejected.

**i18n**: en (default), fa, ar and de, with full UI translation and localized catalog names. Persian and Arabic use RTL layout (`postcss-rtlcss`) and the Vazirmatn font. Currency (USD base), numbers and dates are formatted with `Intl`. The language preference is persisted. A unit test checks that every key used in the source exists and that all locales have the same keys and placeholders.

## Architecture

```
src/
  domain/        pure logic: pricing, inventory, order status machine, overlap, recommendations,
                 random/themed designs, share codec, validation, password hashing (PBKDF2, Web Crypto)
  services/
    api/         API facade (auth, products, orders, designs, gallery, wishlist) — authorization
                 is enforced here; every method is async so it can be swapped for HTTP calls
    storage.ts   key/value persistence (localStorage implementation)
    payment.ts   PaymentProvider interface + mock providers
    seed.ts      demo catalog, users, orders, gallery
  stores/        Pinia view state (auth, catalog, cart, design, wishlist, ...)
  three/         Three.js engine (SceneManager, TankBuilder, object shapes, ThumbnailRenderer)
  i18n/          en.ts defines the schema; fa/ar/de must match it (type-checked)
  pages/, components/, layouts/   PublicLayout, AccountLayout, AdminLayout, BuilderLayout
```

To move to a real backend, re-implement `createApi()` (`src/services/api/index.ts`) with HTTP calls that keep the same method signatures. The UI only talks to `useApi()`.

## Known limitations (important)

- **No real backend.** All data (users, password hashes, orders, stock, gallery) lives in the browser's **localStorage**. It is **not secure** and **not multi-user**: every browser has its own isolated copy, and anyone with access to the browser can read or modify it, including granting themselves admin. Role checks in the API facade and route guards only show the intended authorization model. They do **not** protect anything. A real deployment needs a server-side API with sessions or tokens and a database.
- Passwords are hashed with PBKDF2 (Web Crypto), but the hashes are stored client-side.
- Payments are mocked. No money moves and no card data is stored.
- Uploaded images are stored as compressed data URLs. localStorage is limited to about 5 MB, so large catalogs or many images will hit the quota (the app shows a "storage full" error).
- No emails or notifications are sent. Customers see order updates on their order page.
- Built-in 3D items are procedural. An optional glTF `modelUrl` is loaded at runtime (the host must allow CORS).
- Product names are localized for all demo products; long descriptions and spec values of the demo catalog are in English (admins can add translated descriptions).

## Multi-currency pricing

Prices are stored in a USD base currency. Shoppers can switch the display currency (USD, EUR, IRR Rial, IRT Toman, AED, SAR) in the header; the first-visit default follows the language (en → USD, de → EUR, fa → Toman, ar → AED) until a choice is made. Admins edit exchange rates, enable/disable currencies and pick the default in **Admin → Settings**. Toman is always Rial ÷ 10. The shipped rates (notably IRR) are only indicative demo values. Orders snapshot the currency and rate used at checkout while keeping USD amounts for inventory and revenue.
