# AvailCore API Server

Express 5 + TypeScript + Prisma 7 (PostgreSQL) backend for the **AvailCore** home-service booking marketplace.
Its DTOs mirror the frontend's `client/types/index.ts` shapes one-to-one, so the Next.js client can be wired to it without adapters.

- Base URL: `http://localhost:5000/api/v1`
- Auth: JWT `accessToken` / `refreshToken` in **httpOnly cookies** (no token in JSON)
- Currency: BDT (`৳`), prices stored as whole taka
- Demo-friendly: OTP codes are returned in API responses instead of being emailed, and payments are completed through a **signed simulated Stripe webhook**

---

## 1. Quick start

```bash
cd server
npm install               # also runs `prisma generate`
cp .env.example .env      # fill DATABASE_URL and secrets
npx prisma migrate deploy # apply migrations to the database
npm run seeding           # seed demo users, categories, services, bookings, payments
npm run dev               # http://localhost:5000 (tsx watch)
```

Production-style run: `npm run build` (bundles to `api/server.js`) or `npm start` (`tsx src/server.ts`).

### Environment (`.env`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | — | PostgreSQL connection string |
| `PORT` | no | `5000` | HTTP port |
| `NODE_ENV` | no | `development` | Rate limiters are skipped when `test` |
| `CLIENT_URL` / `FRONTEND_URL` | no | `http://localhost:3000` | Allowed CORS origins |
| `ACCESS_TOKEN_SECRET` / `REFRESH_TOKEN_SECRET` | no | dev fallback | JWT signing keys (set real values in prod) |
| `ACCESS_TOKEN_EXPIRES_IN` / `REFRESH_TOKEN_EXPIRES_IN` | no | `1d` / `7d` | Cookie lifetimes |
| `OTP_EXPIRES_MINUTES` | no | `10` | Email / reset OTP TTL |
| `TOTP_PENDING_EXPIRES_MINUTES` | no | `5` | 2FA setup secret TTL |
| `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` | no | — | Credentials used by `POST /auth/demo-login` for the `ADMIN` role |
| `DEMO_PROVIDER_EMAIL` / `DEMO_PROVIDER_PASSWORD` | no | — | Credentials used by `POST /auth/demo-login` for the `PROVIDER` role |
| `DEMO_CUSTOMER_EMAIL` / `DEMO_CUSTOMER_PASSWORD` | no | — | Credentials used by `POST /auth/demo-login` for the `CUSTOMER` role |
| `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY` | no | — | Enable real Stripe PaymentIntents checkout. Left empty, the signed simulated checkout fallback is used. |
| `STRIPE_CURRENCY` | no | `bdt` | Stripe currency code |
| `STRIPE_WEBHOOK_SECRET` | no | dev fallback | HMAC key for simulated checkout tokens |
| `IMGBB_API_KEY` | no | — | ImgBB API key for `POST /uploads/image` ([api.imgbb.com](https://api.imgbb.com/)) |
| `EMAIL_SENDER_SMTP_USER` / `EMAIL_SENDER_SMTP_PASS` | no | — | SMTP credentials (Gmail account + App Password). Empty → OTP codes are returned in API responses when `NODE_ENV !== "production"`. |
| `EMAIL_SENDER_SMTP_HOST` / `EMAIL_SENDER_SMTP_PORT` | no | `smtp.gmail.com` / `465` | SMTP host and port (465 TLS, 587 STARTTLS) |
| `EMAIL_SENDER_SMTP_FROM` | no | `AvailCore <SMTP_USER>` | Sender header |
| `BETTER_AUTH_*`, `GOOGLE_*`, `CLOUDINARY_*`, `OpenRouter_API_KEY` | no | — | Optional integrations |

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with watch mode |
| `npm start` | Start once with `tsx` |
| `npm run build` | `prisma generate` + bundle to `api/server.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seeding` | Reset & seed the demo dataset (`prisma/seed.ts`) |
| `npm run migrate` | `prisma migrate dev` (create/apply a migration) |
| `npm run generate` | Regenerate the Prisma client into `generated/prisma` |

> `seeding` is **destructive**: it wipes users, sessions, categories, services, bookings and payments, then inserts the demo dataset (19 users, 8 categories, 21 services, 37 bookings, 37 payments).

---

## 2. Demo accounts

All demo accounts use password `Demo@1234` except the full admin (`Admin@1234`). The three project-seeded accounts below all use password `As1234567890`.

| Role | Email | Name |
| --- | --- | --- |
| ADMIN (full) | `availcore.admin@gmail.com` | AvailCore Admin |
| PROVIDER | `availcore.provider@gmail.com` | AvailCore Provider (AvailCore Home Services) |
| CUSTOMER | `availcore.customer@gmail.com` | AvailCore Customer |

| Role | Email | Notes |
| --- | --- | --- |
| CUSTOMER | `customer@availcore.com` | Nusrat Jahan — demo login role `CUSTOMER` |
| PROVIDER | `provider@availcore.com` | Rafiq Hasan / Fixwell Home Services — demo login role `PROVIDER` |
| PROVIDER | `ayesha@brightspark.com`, `imran@coolairpro.com`, `shafiq@finishlinebd.com`, `maya@pestawaydhaka.com`, `tanvir@alamappliance.com` | Additional providers |
| ADMIN (read-only) | `demo-admin@availcore.com` | Demo login role `ADMIN`. Can read everything, **every mutation returns 403** |
| ADMIN (full) | `admin@availcore.com` | Password `Admin@1234`. Can manage users, services, refunds |
| 2FA user | `twofactor@availcore.com` | TOTP secret `JBSWY3DPEHPK3PXP` |
| Blocked user | `jahid@example.com` | Sign-in rejected with 403 |
| Google demo | `arif.mahmud@gmail.com` | `POST /auth/google-demo` |

Other customers: `farhana@example.com`, `sakib@example.com`, `mehjabin@example.com`, `rezaul@example.com`.

The three project-seeded accounts each own seeded data: the provider owns 4 services, the customer has 4 bookings on those services (pending, accepted, paid, completed), and the admin can manage every listing. `POST /auth/demo-login` with `{ "role": "CUSTOMER" | "PROVIDER" | "ADMIN" }` takes no email or password from the client; the server reads the matching `DEMO_*` credentials from `.env`, verifies them through the normal login flow and sets the session cookies.

---

## 3. Response format

Success:

```json
{
  "success": true,
  "message": "Services retrieved successfully.",
  "data": [ ... ],
  "meta": { "page": 1, "limit": 6, "total": 17, "totalPages": 3 }
}
```

Error (handled centrally by `globalErrorHandler`):

```json
{
  "success": false,
  "message": "Validation failed. Please check the highlighted fields.",
  "errorSources": [{ "path": "body.price", "message": "Price must be at least ৳100." }],
  "error": { "statusCode": 400 }
}
```

- `meta` is present on paginated list endpoints only.
- Zod issues become `errorSources` with dotted paths (e.g. `body.email`, `query.sort`).
- Unexpected 5xx responses include `stack` only in development.
- Unknown routes return JSON `404`; all errors use the same envelope.

### Domain DTOs (`src/interfaces/domain.interface.ts`)

- `PublicUser` — `id, name, email, role, phone, address, image, emailVerified, twoFactorEnabled, isBlocked, readOnly, businessName, createdAt, updatedAt` (never password/TOTP secret)
- `CategoryDTO` — `id, name, slug, icon, description, serviceCount`
- `ServiceDTO` — `id, title, slug, description, price, duration, image, categoryId, providerId, areas, status, highlights, createdAt, updatedAt, category, provider`
- `BookingDTO` — `id, ref, customerId, providerId, serviceId, categoryId, serviceTitle, serviceImage, providerName, customerName, customerPhone, providerPhone, scheduledAt, address, notes, amount, duration, status, rejectionNote, refundEligible, timeline, payment, createdAt, updatedAt`
  - `serviceId` is `""` when the provider deleted the service; snapshot fields stay intact.
- `PaymentDTO` — `id, ref, bookingId, customerId, providerId, amount, status, method, gateway, stripeRef, paidAt, refundState, refundRequestedAt, refundedAt, createdAt, updatedAt, booking?`
- `TimelineEventDTO` — `{ status, label, at, note? }`
- `LoginResultDTO` variants: `{ status: "ok", user }`, `{ status: "two-factor", pendingToken, expiresAt, pending? }`, `{ status: "unverified", email, code? }`

---

## 4. Business rules

### Auth & accounts
- Registration always creates a `CUSTOMER` (any `role` sent is ignored); a branded 6-digit OTP email is sent through SMTP. In non-production the code is also returned as `code` when email delivery is unavailable; `delivered` reports whether SMTP accepted the message.
- `verify-email` consumes the OTP, marks `emailVerified`, and signs the user in (sets cookies).
- `login`: unverified → `status: "unverified"` with fresh OTP; 2FA enabled → `status: "two-factor"` with a short-lived `pendingToken` (no cookie yet); success → `status: "ok"` + cookies.
- `verify-totp` requires the `pendingToken` from `/login` and a valid 6-digit TOTP; a raw `userId` is not accepted.
- Blocked accounts are rejected on login, demo-login, and every authenticated request (the user row is re-read on each request, so blocking revokes live sessions immediately).
- Demo admin (`demo-admin@availcore.com`) is read-only: reads succeed, any mutation through `denyReadOnly` returns 403.
- Admins cannot change their own role or block their own account.
- Password policy: 8–72 chars, at least one letter and one digit. Name: 2–60, letters/spaces/`.`/`'`/`-`. Phone regex `^[+0-9()\-\s]{7,20}$` (optional).
- Forgot password sends a branded reset-code email for known accounts and never reveals whether an email exists (`{ code?, delivered }`). In non-production the code is returned when email delivery is unavailable. OTPs are single-use and expire.

### Services
- `title` ≥ 4, `description` ≥ 20, valid category, whole-number price 100–500000, duration ≥ 30 minutes.
- `areas` 1–12 (default `["Dhaka"]`), `highlights` ≤ 8 items each ≤ 90 chars, `image` is an `https://` URL, a local `/path`, or empty.
- Slug is derived from the title and uniquified (`title-2`, `title-3`, …).
- Deleting a service is blocked (409) while it has an open booking (`PENDING` / `ACCEPTED` / `PAID`). Historical bookings keep snapshot fields after deletion.
- Public list/detail only returns `ACTIVE` services; admins can toggle `ACTIVE` / `INACTIVE`.

### Bookings
- State flow: `PENDING → ACCEPTED → PAID → COMPLETED`; `REJECTED` and `CANCELLED` are terminal.
- Only `CUSTOMER` creates/cancels bookings; only the assigned `PROVIDER` accepts/rejects/completes.
- Accepting a booking rejects (409) slots that overlap with the provider's other `ACCEPTED`/`PAID` bookings.
- Reject requires a note (3–240 chars) and fails the PENDING payment.
- `complete` is rejected unless the booking is `PAID`.
- Cancelling a `PAID` booking at least 24 h before `scheduledAt` sets the payment to `refundState: "REQUESTED"`; within 24 h no refund is requested. Unpaid cancels mark the pending payment `FAILED`.
- Timeline events are appended chronologically (`CREATED`, `ACCEPTED`, `REJECTED`, `PAID`, `COMPLETED`, `CANCELLED`, `Refund processed`).
- `GET /bookings` and `GET /bookings/:id` are scoped: customers see their own, providers see bookings assigned to them, admins see all.
- `GET /bookings/:id` accepts either the id (`b-…`) or the ref (`AC-…`).

### Payments
**Real Stripe PaymentIntents (when `STRIPE_SECRET_KEY` + `STRIPE_PUBLISHABLE_KEY` are set, no webhook required):**
1. `POST /payments/create-intent` (CUSTOMER) — `{ bookingId }`; booking must be `ACCEPTED` and owned by the caller. Creates/reuses the payment row, creates a Stripe PaymentIntent in `STRIPE_CURRENCY` (default `bdt`, amount in poisha = BDT × 100) with metadata `bookingId, paymentId, customerId, bookingRef`, stores `transactionId = intent.id`, returns `{ mode: "stripe", clientSecret, paymentIntentId, publishableKey, amount, currency, payment, booking }`.
2. Client confirms the PaymentIntent with Stripe.js (Payment Element / card), then calls `POST /payments/confirm-intent` (CUSTOMER) — `{ paymentIntentId, bookingId? }`. The server retrieves the PaymentIntent from Stripe and verifies status, metadata and amount:
   - `succeeded` → payment `PAID`, card brand/last-4 label, `stripeRef` = charge id, booking `PAID`, timeline event appended.
   - declined/cancelled → payment `FAILED`, booking stays `ACCEPTED` for a retry. Processing → returns `outcome: "PENDING"`.
   - Mismatched metadata/amount or a payment intent belonging to another user → `400`.

**Simulated fallback (used by local demos when Stripe keys are absent):**
1. `POST /payments/checkout` (CUSTOMER) — booking must be `ACCEPTED` and owned by the caller. Creates/reuses the single `PENDING` payment row and returns an HMAC-signed `checkoutToken` (payload: paymentId, bookingId, outcome, cardLast4, exp, nonce; 10-minute TTL; signed with `STRIPE_WEBHOOK_SECRET`).
   - `simulateFailure: true` produces a `FAILED` outcome token; default card last-4 is `4242` (success) or `0002` (failure); override with `cardLast4`.
2. `POST /payments/webhook` (public) — pass `{ "token": "…" }` or header `x-availcore-signature` / `stripe-signature`.
   - Valid `SUCCEEDED` → payment `PAID` (`method` `Visa •••• 4242`, `stripeRef` `pi_3Q…`, `paidAt`), booking `PAID`, timeline event "Payment confirmed by Stripe". Replays are idempotent.
   - Valid `FAILED` → payment `FAILED`, booking stays `ACCEPTED` so the customer can retry (the same payment row is reused).
   - Bad signature / tampered / expired / missing token → 400.
3. `GET /payments`, `GET /payments/:id` — scoped by role (customer owns, provider earns, admin all).
4. `GET /payments/stats` — role-aware shape (see below).

### Admin
- Full admin can mark a `REQUESTED` refund as done: payment → `status: "REFUNDED"`, `refundState: "REFUNDED"`, `refundedAt` set; booking timeline gets "Refund processed" with the note `Manual refund of ৳{amount} completed by AvailCore.`
- Blocking a user deletes Better Auth sessions; AvailCore JWT sessions are rejected on the next request via the DB check.
- Role changes take effect on the user's next request (role is re-read from the DB).

---

## 5. API reference

All endpoints are under `/api/v1`. `auth` = authenticated (`checkAuth()`), role in parentheses = restricted.

### Health & root
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/` (no `/api/v1`) | public | Service banner |
| GET | `/health` | public | `{ status: "ok", timestamp }` |

### Auth — `/auth`
| Method | Path | Access | Body / notes |
| --- | --- | --- | --- |
| POST | `/register` | public | `{ name, email, password }` → 201 `{ user, code, delivered }` (emails OTP; `code` only when delivery unavailable in non-production) |
| POST | `/verify-email` | public | `{ email, code }` → `{ user }` + sets cookies |
| POST | `/resend-otp` | public | `{ email }` → `{ code, delivered }` |
| POST | `/login` | public | `{ email, password }` → `LoginResultDTO` (`ok` sets cookies) |
| POST | `/demo-login` | public | `{ role: "CUSTOMER" \| "PROVIDER" \| "ADMIN" }` → server logs in with `DEMO_*` env credentials and sets cookies |
| POST | `/google-demo` | public | signs in as the Google demo customer |
| POST | `/verify-totp` | public | `{ pendingToken, code }` → `{ status: "ok", user }` + cookies |
| POST | `/forgot-password` | public | `{ email }` → `{ code?, delivered }` (sends reset email) |
| POST | `/verify-reset-otp` | public | `{ email, otp }` → `{ valid: true }` |
| POST | `/reset-password` | public | `{ email, otp, newPassword }` |
| POST | `/logout` | public | clears cookies |
| GET | `/me` | auth | `{ user }` |

### Users — `/users` (all authenticated)
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/me` | Current user DTO |
| PATCH | `/me` | Profile: `name?, phone?, address?, image?` (read-only blocked) |
| PATCH | `/me/password` | `{ currentPassword, newPassword }` |
| POST | `/me/2fa/setup` | Returns `{ secret, otpauthUrl, expiresAt }`; 400 if already enabled |
| POST | `/me/2fa/confirm` | `{ code }` enables 2FA |
| POST | `/me/2fa/disable` | `{ code }` disables 2FA |

### Categories — `/categories` (public)
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/` | Active categories with `serviceCount` |
| GET | `/:idOrSlug` | Category by id (`cat-cleaning`) or slug (`cleaning`) |

### Services — `/services`
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/` | public | Query: `search, category (id or slug), providerId, minPrice, maxPrice, area, sort=newest\|price-asc\|price-desc\|rating, page=1, limit=6` (max 50) |
| GET | `/featured` | public | Query: `limit` (default 6) — top active services |
| GET | `/mine` | PROVIDER | All services owned by the caller |
| POST | `/` | PROVIDER | Create; body `title, categoryId, description, price, duration, areas?, highlights?, image?, status?` → 201 |
| GET | `/:id` | public | By id or slug; `ACTIVE` only |
| PATCH | `/:id` | PROVIDER (owner) | Partial update; slug regenerated if title changes |
| DELETE | `/:id` | PROVIDER (owner) | 409 if an open booking exists |

### Bookings — `/bookings` (all authenticated)
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/stats` | auth | Role-aware stats |
| GET | `/` | auth | Query: `status, serviceId, search, sort=newest\|oldest\|scheduled-asc\|scheduled-desc, page=1, limit=10` (max 50) |
| POST | `/` | CUSTOMER | `{ serviceId, scheduledAt (ISO, future), address (10–240), notes? }` → 201 booking incl. pending payment |
| GET | `/:id` | auth (owner/provider/admin) | id or `AC-…` ref |
| POST | `/:id/accept` | PROVIDER | `PENDING → ACCEPTED`; 409 on slot overlap |
| POST | `/:id/reject` | PROVIDER | `{ note }` (3–240) → `REJECTED` |
| POST | `/:id/complete` | PROVIDER | `PAID → COMPLETED` |
| POST | `/:id/cancel` | CUSTOMER | Returns `{ booking, refundEligible, note }` |

**Booking stats shapes** (`data`):
- ADMIN: `role`, `totalBookings`, `byStatus`, `bookingsThisMonth`, `series` (6 months of booking counts), `recentBookings` (6), `users {total, customers, providers, admins, blocked}`, `services {total, active}`.
- PROVIDER: `role`, `totalBookings`, `byStatus`, `totalServices`, `activeServices`, `pending[]`, `pendingTotal`, `upcoming[]`, `awaitingPayment[]`, `completedCount`, `recentCompleted` (4), `totalEarned`, `monthEarned`, `securedUpcoming`, `series` (6 months of earnings).
- CUSTOMER: `role`, `totalBookings`, `byStatus`, `upcoming[]`, `nextVisit`, `awaitingPayment[]`, `awaitingTotal`, `completedCount`, `totalPaid`, `paidCount`, `recentBookings` (5), `series` (6 months of spend).

### Payments — `/payments`
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/create-intent` | CUSTOMER | `{ bookingId }` → Stripe PaymentIntent `{ clientSecret, paymentIntentId, publishableKey, amount, currency, payment, booking }` (503 if Stripe keys are missing) |
| POST | `/confirm-intent` | CUSTOMER | `{ paymentIntentId, bookingId? }` → verifies with Stripe → `{ verified, outcome: "SUCCEEDED" \| "FAILED" \| "PENDING", payment, booking }` |
| POST | `/webhook` | public | Simulated fallback: `{ token }` or signature header |
| POST | `/checkout` | CUSTOMER | Simulated fallback: `{ bookingId, simulateFailure?, cardLast4? }` → `{ payment, booking, checkoutToken, outcome, amount, currency, expiresAt, webhookEndpoint }` |
| GET | `/stats` | auth | Role-aware stats |
| GET | `/` | auth | Query: `status, refundState, bookingId, page=1, limit=10` |
| GET | `/:id` | auth (owner/provider/admin) | Payment DTO |

**Payment stats shapes** (`data`):
- ADMIN: `paidVolume, paidCount, refundedTotal, refundedCount, refundRequests[], pendingRefundTotal, failedCount, pendingCount, series`.
- PROVIDER: `rows: [{ payment, booking }], paidCount, totalEarned, monthEarned, monthCount, refundedTotal, average, series, topServices: [{ title, count, revenue }], topMax, pendingRefundCount, pendingRefundTotal`.
- CUSTOMER: `totalPaid, paidCount, monthSpent, totalRefunded, refundedCount, pendingRefunds[], pendingRefundTotal, failedCount, series`.

### Uploads — `/uploads` (authenticated, read-only demo admin blocked)
| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/image` | auth | `multipart/form-data` with field `image` (JPG/PNG/WebP/GIF/AVIF, max 5 MB) → uploads to ImgBB → `{ url, displayUrl, deleteUrl, thumbUrl, width, height, size, provider: "imgbb" }`. Returns 503 when `IMGBB_API_KEY` is empty. |

Use the returned `displayUrl` as `image` in `PATCH /users/me` or `POST/PATCH /services`.

### Admin — `/admin` (ADMIN; mutations also require full-access admin)
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/overview` | `totals {users, customers, providers, admins, blocked}`, `services {total, active}`, `bookingsTotal`, `monthBookings`, `paidVolume`, `paidCount`, `refundedTotal`, `refundedCount`, `refundRequests[]`, `statusCounts[]`, `maxStatus`, `series`, `revenueSeries`, `recentBookings`, `recentPayments` |
| GET | `/users` | Query: `search, role, blocked=true\|false, page, limit`; items add `bookingsCount, servicesCount, totalSpent` |
| PATCH | `/users/:id/role` | `{ role: "CUSTOMER" \| "PROVIDER" \| "ADMIN" }` |
| PATCH | `/users/:id/block` | `{ blocked: boolean }` |
| GET | `/services` | Query: `search, status, categoryId, providerId, page, limit`; items add `bookingsCount` |
| PATCH | `/services/:id/status` | `{ status: "ACTIVE" \| "INACTIVE" }` |
| GET | `/bookings` | Query: `status, customerId, providerId, serviceId, search, page, limit` |
| GET | `/payments` | Query: `status, refundState, bookingId, search, page, limit` |
| POST | `/payments/:id/refund-done` | Marks a `REQUESTED` refund as `REFUNDED` and appends a timeline event |

---

## 6. Project structure & module pattern

```
server/
├─ prisma/
│  ├─ schema.prisma            # Postgres schema (User, Category, Service, Booking, Payment, Session…)
│  ├─ migrations/              # SQL migrations (incl. AvailCore domain alignment)
│  └─ seed.ts                  # Demo dataset (bcrypt-hashed passwords, TOTP secret, bookings, payments)
├─ generated/prisma/           # Generated Prisma client (do not edit)
└─ src/
   ├─ server.ts                # Connects DB, starts HTTP listener
   ├─ app.ts                   # helmet, CORS, cookie-parser, rate limit, Better Auth, JSON, routes, 404, errors
   ├─ index.ts                 # /api/v1 router mounting every module
   ├─ config/                  # env.ts, cloudinary.config.ts
   ├─ lib/                     # prisma.ts, auth.ts (Better Auth mount at /api/auth/*)
   ├─ middleware/              # checkAuth.ts, validateRequest.ts, globalErrorHandler.ts
   ├─ errorHelpers/            # AppError.ts, handleZodError.ts
   ├─ interfaces/              # domain.interface.ts (DTOs), error.interface.ts
   ├─ utils/                   # mappers, timeline, period, refs, otp, totp, jwt, token, cookie, session, slug, password, sendResponse, catchAsync
   └─ modules/
      ├─ auth/        auth.{route,controller,service,validation,type}.ts
      ├─ users/       users.{route,controller,service,validation,type}.ts
      ├─ categories/  categories.{route,controller,service,validation,type}.ts
      ├─ services/    services.{route,controller,service,validation,type}.ts
      ├─ bookings/    bookings.{route,controller,service,validation,type}.ts
      ├─ payments/    payments.{route,controller,service,validation,type}.ts
      └─ admin/       admin.{route,controller,service,validation,type}.ts
```

Every module follows the same five-file split:

| File | Responsibility |
| --- | --- |
| `*.route.ts` | Express `Router`, middleware chain (`checkAuth(...roles)`, `denyReadOnly`, `validateRequest(schema)`) and controller binding |
| `*.controller.ts` | Thin request/response layer using `catchAsync` + `sendResponse`; never touches Prisma |
| `*.service.ts` | Business rules, Prisma queries/transactions, DTO mapping via `utils/mappers.ts`; throws `AppError` |
| `*.validation.ts` | Zod schemas shaped `z.object({ body?, params?, query?, cookies? })` with user-facing messages |
| `*.type.ts` | TypeScript input/query/DTO-extension types for the module |

To add a module: create the five files, mount the router in `src/index.ts` under `/api/v1/<name>`, and add DTOs to `src/interfaces/domain.interface.ts` if new shapes are needed.

### Middleware notes
- `checkAuth(...roles)`: reads the `accessToken` cookie, verifies the JWT, **re-reads the user** from the DB (catches deleted/blocked/role-changed users), enforces role list, attaches `req.user = { userId, role, email, name, readOnly }`.
- `denyReadOnly`: rejects the demo admin (or any `readOnly` session) with 403 on mutations.
- `validateRequest(schema)`: parses each request part separately, replaces `req.body / req.params / req.cookies`, and redefines `req.query` (Express 5 getter). Zod issues are re-thrown for `globalErrorHandler`.
- `globalErrorHandler`: normalizes `AppError`, `ZodError`, JWT errors and Prisma errors into the standard envelope; 4xx logs are one-liners in development, 5xx include the stack.
- Security: `helmet`, CORS with credentials for `CLIENT_URL`/`FRONTEND_URL`/localhost:3000 and `*.vercel.app`, global rate limits (1000 req / 15 min per IP; 150 / 15 min on `/api/v1/auth`), 1 MB JSON/urlencoded limit.

---

## 7. Database & seed

- Engine: PostgreSQL (works with Prisma Postgres cloud URLs, local Postgres, etc.).
- Schema: `prisma/schema.prisma`; client is generated to `generated/prisma` (configured in `prisma.config.ts`).
- Migrations: applied with `npx prisma migrate deploy`. Since `prisma migrate dev` can be interactive, offline migrations are generated with:
  `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`
  and saved under `prisma/migrations/<timestamp>_<name>/migration.sql`.
- Domain enum values: `AppRole` `CUSTOMER | PROVIDER | ADMIN`; `BookingStatus` `PENDING | ACCEPTED | PAID | COMPLETED | REJECTED | CANCELLED`; `PaymentStatus` `PENDING | PAID | FAILED | REFUNDED`; `RefundState` `NONE | REQUESTED | REFUNDED`; `ServiceStatus` `ACTIVE | INACTIVE`.
- `Booking.serviceId` is nullable (`onDelete: SetNull`) so providers can delete services while history survives.
- `User` mirrors Better Auth fields (`role`, `banned`, `banReason`, `banExpires`, `twoFactorEnabled`, `totpSecret`, `totpPendingSecret`, `totpPendingExpiresAt`, …) while AvailCore auth uses its own JWT cookies.

---

## 8. Verification

The API was smoke-tested end-to-end against the seeded cloud database (194 assertions, all passing) covering:

- health, 404 envelope, categories (id/slug), services list filters/sort/pagination/search/price band/area/featured/detail by id & slug, validation errors;
- register → OTP resend → verify → session cookie → logout → login; weak password, duplicate email, wrong password, blocked login;
- profile update/validation, password change, forgot → verify OTP → reset (single-use), login with new password;
- 2FA setup/confirm/disable, 2FA login with `pendingToken`, invalid TOTP, bad pending token, seeded `twofactor@availcore.com` flow;
- demo-login (all roles), Google demo, read-only demo admin 403 on every mutation;
- booking create → accept → overlap 409 → reject with note → unpaid complete 400 → checkout → webhook success/replay/tamper/missing → decline → retry → complete;
- paid cancel ≥ 24 h → refund `REQUESTED` → admin `refund-done` → `REFUNDED` + timeline; paid cancel < 24 h no refund; unpaid cancel;
- provider service CRUD, duplicate-title slug suffix, category validation, ownership guards, delete blocked by open booking, history snapshot after deletion;
- role-aware stats endpoints; admin overview shape, users search/filter, role change, block/unblock (live session revoked), services status toggle (hidden from public & unbookable), bookings/payments filters, self-protection rules;
- RBAC and anonymous guards across all routers.

---

## 9. Current status & next step

- The backend is complete for every flow the frontend supports and matches `client/types/index.ts`.
- The **frontend still runs on its `localStorage` demo layer** (`client/lib/db.ts`). The next step is to swap `client/lib/db.ts` calls for `fetch(..., { credentials: "include" })` against `http://localhost:5000/api/v1` (set `NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1` and `NEXT_PUBLIC_AUTH_URL=http://localhost:5000`), using the response DTOs directly.
- Notes for production hardening: replace the simulated checkout/webhook with real Stripe, send OTPs by email instead of returning `code`, and set strong JWT/auth secrets.
