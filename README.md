# Vidhai Robotics

**Smart Technology. Smarter Farming.**

A frontend **demonstration** of an e-commerce store for IoT and smart-farming products, with a customer website and a Super Admin panel that share one mock database in the browser.

> ⚠️ **This is a demo.** There is no server. Authentication, payments, permissions and data storage are all simulated in the browser and can be changed by anyone with developer tools. Products, prices, specifications, reviews, people and contact details are fictional sample data. Do not use it to take real orders.

## Technology

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · React Router · Framer Motion · Recharts · React Hook Form + Zod · Sonner · Zustand (UI state only) · Lucide icons · Vitest · Playwright (core)

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # development server (address is printed, usually http://localhost:5173)
npm run build      # type check + production build into dist/
npm run preview    # serve the production build
```

| Script | Purpose |
|---|---|
| `npm run typecheck` | TypeScript, no output |
| `npm run lint` | ESLint, zero warnings allowed |
| `npm test` | Unit tests for business rules and data handling |
| `npm run test:e2e` | Browser workflows against `dist/`. Run `npm run build` first. Uses installed Microsoft Edge (`E2E_CHANNEL=chrome` for Chrome). The full run takes several minutes because it checks every page at eight screen widths; set `E2E_SKIP_LAYOUT=1` to skip that sweep. Screenshots go to `e2e/screenshots/` |
| `npm run images` | Regenerate the original SVG product and banner artwork (needs Node 22.18+) |

**Vercel:** [vercel.json](vercel.json) sets the build, the single-page-app fallback, caching and security headers. Deploy with `npx vercel` (preview) or `npx vercel --prod`, or import the repository in the Vercel dashboard. If you later load images, fonts, scripts or APIs from another domain (Firebase, for example), add it to the `Content-Security-Policy` there.

For other static hosting, serve `dist/` with a fallback to `index.html` for unknown paths (`public/_redirects` does this on Netlify-style hosts). The app assumes it is served from the domain root.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | `farmer@example.com` | `Demo@123` |
| Super Admin | `admin@vidhai.example` | `Admin@123` |
| Catalogue Manager | `catalogue@vidhai.example` | `Admin@123` |
| Order Manager | `orders@vidhai.example` | `Admin@123` |
| Customer Support Executive | `support@vidhai.example` | `Admin@123` |

Admin sign-in is at `/admin/login`.

## Demo coupons

Dates are relative to the day the sample data was created.

| Code | Offer |
|---|---|
| `VIDHAI10` | 10% off (maximum ₹2,000) |
| `FARM500` | ₹500 off orders of ₹5,000 or more |
| `FREESHIP` | Free standard shipping |
| `WELCOME200` | ₹200 off orders above ₹1,500 |
| `KHARIF5` | 5% off (maximum ₹750) |
| `SOLAR1000` | ₹1,000 off orders above ₹10,000 |
| `GROW20` | 20% off orders above ₹8,000, limited uses |
| `MONSOON15` | Expired — for testing |
| `RABI2027` | Not yet active — for testing |
| `STAFF25` | Disabled — for testing |

## Features

**Customer website** — homepage with admin-controlled hero slides, banners and sections · category mega menu and mobile drawer · search suggestions · filtering, sorting, grid/list and pagination · product pages with gallery zoom, variations, demo PIN checker, specifications and reviews · comparison (up to 4) · wishlist · cart and quick-cart drawer · coupons · five-step checkout with Cash on Delivery and simulated UPI, card and net banking (success or failure) · account area with addresses, order tracking, printable demo invoices, cancellations, returns and support tickets · contact and FAQ pages.

**Admin panel** — dashboard with date filters and charts · products (add, edit, duplicate, bulk actions, CSV) · categories and brands · inventory with movement history · order processing · customers · payments · returns and refunds · invoices · coupons · banners with live preview · review moderation · enquiries and tickets · ten reports with CSV export and print · homepage, page and FAQ content · admin users and simulated permissions · notifications · settings · demo data tools.

### Routes

Customer: `/ /shop /categories /category/:slug /solutions /product/:slug /search /compare /wishlist /cart /checkout /order-success/:id /login /register /forgot-password /account` (`/profile /addresses /orders /orders/:id /orders/:id/invoice /returns /support`) `/about /contact /faq /privacy-policy /terms-and-conditions /shipping-policy /cancellation-policy /return-policy`

Admin: `/admin/login /admin/dashboard /admin/products` (`/add`, `/:id/edit`) `/admin/categories /admin/brands /admin/inventory /admin/orders` (`/:id`) `/admin/customers` (`/:id`) `/admin/payments /admin/refunds /admin/coupons /admin/banners /admin/reviews /admin/invoices` (`/:id`) `/admin/enquiries /admin/support /admin/reports /admin/content` (`/pages`) `/admin/faq /admin/notifications /admin/users /admin/settings /admin/profile`

## Architecture

```
src/
  pages/{customer,admin}   screens (lazy-loaded)
  layouts/  components/    shared UI
  hooks/                   reactive reads (useSyncExternalStore)
  services/                business rules; every write goes through here
  repositories/            snapshot/subscribe + transactional mutate, sessions
  data/                    database.ts (persistence engine), seed.ts, mock/
  stores/                  transient UI state (cart drawer, dialogs)
  types/ utils/ constants/
```

### Mock database

One versioned JSON document in `localStorage` under `vidhai.db`, holding every collection (products, categories, brands, customers, orders, payments, coupons, reviews, carts, wishlists, inventory transactions, returns, tickets, enquiries, banners, FAQs, pages, admin users, notifications, settings, activity).

- **Transactions** — a service call changes private copies and writes them in one step; a failed rule or a full storage quota leaves the data untouched.
- **Sync** — every screen subscribes to the store, and the browser `storage` event carries changes to other tabs.
- **Resilience** — data is validated on load. Unreadable data is backed up to `vidhai.db.corrupt-backup` and replaced with sample data. If storage is unavailable the app runs in memory and warns you.
- **Scope** — data belongs to one browser profile on one origin. It is not shared between devices, and uploaded images count towards the browser's storage quota (roughly 5 MB).

UI code never reads `localStorage`; it uses the hooks and services.

### Resetting data

In **Admin → Settings → Demo Data Management**:

- **Reset Demo Database** — removes orders and other activity; keeps catalogue, content and settings.
- **Restore Original Sample Data** — replaces everything with a fresh sample set.
- **Export / Import JSON** — back up or restore; imports are validated first.

Clearing the site's browser storage also restores the sample data.

## Moving to Firebase

No Firebase code or credentials are included. Suggested path:

1. **Project setup** — create a Firebase project; put the web config in `.env.local` as `VITE_FIREBASE_*` variables (already git-ignored).
2. **Authentication** — replace `services/authService.ts` and `repositories/session.ts` with Firebase Authentication. Give admins **custom claims** set by a trusted server; never trust a role stored by the client. Delete `passwordDigest` — it is a non-cryptographic placeholder.
3. **Data** — map each collection to Firestore. Keep private fields (admin notes, customer notes, payments) out of documents customers can read.
4. **Reads** — replace `repository.snapshot/subscribe` with `onSnapshot` listeners and query only what each screen needs. Today's screens filter whole collections in memory, so admin lists need server-side pagination and aggregated report data.
5. **Writes** — service methods are already `async` and return `{ ok, data | error }`. Move order placement, stock changes, coupon redemption, refunds and ID generation into **Cloud Functions** using Firestore transactions.
6. **Files** — upload product and banner images to Cloud Storage and save URLs instead of data URLs.
7. **Security** — write Firestore and Storage rules, test them with the emulator, and enable App Check.
8. **Migration** — the JSON export is a convenient source for seeding catalogue and content.

## Limitations

- Authentication and role permissions are **not security**; they only show or hide screens.
- No real payment, shipping, email, SMS or courier integration. The PIN checker and delivery estimates are made up.
- "Forgot password" shows the reset code on screen instead of emailing it, so it verifies nothing.
- Invoices are marked demo and are not GST tax invoices. Tax is a simple per-product percentage.
- Returns and cancellations apply to whole orders, not individual items.
- Vendor, delivery-partner, native app, PWA, chatbot and IoT device features are out of scope.
- SEO is basic (titles, descriptions, Open Graph, structured data). The build is `noindex` and blocks crawlers.

## Before commercial use

At a minimum you need: real authentication and server-enforced authorisation; a payment gateway with server-side signature verification and webhooks; server-side validation of prices, stock, coupons and totals; protection of personal data (access rules, encryption, retention, consent, compliance with India's DPDP Act); GST-compliant invoicing; legally reviewed policy pages; real, verified product information and photography; real business contact details; rate limiting, logging, monitoring and backups; and an accessibility and security review.

## Image credits

Five photographs are from Wikimedia Commons under Creative Commons or public-domain terms and **require attribution** — see [public/images/photos/CREDITS.md](public/images/photos/CREDITS.md), which the site footer links to. All other artwork is original and generated by `scripts/generate-images.mjs`.
#   v i d h a i r o b o t i c s  
 #   v i d h a i r o b o t i c s  
 