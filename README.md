# AvailCore — Backend API

Express 5 + TypeScript + Prisma 7 (PostgreSQL) REST API for the **AvailCore** home-service booking marketplace. Designed to power the Next.js frontend with strict Zod validation, conflict-safe booking transitions, Stripe PaymentIntents, TOTP 2FA, image uploads, and a token-efficient AI assistant.

## Live Links

- **Backend API:** https://availcoreserver.vercel.app/api/v1
- **Health Check:** https://availcoreserver.vercel.app/api/v1/health
- **Frontend App:** https://availcore.vercel.app

---

## The Problem

Home-service platforms frequently break down at the data and workflow layer:
- **Race conditions & double-bookings:** Providers get booked for overlapping slots without server-side time-window checks.
- **Premature or unverified payments:** Bookings get marked paid before provider acceptance or without server-side payment verification.
- **Inconsistent state transitions:** Missing guards allow invalid status jumps (e.g., completing an unpaid booking or refunding a cancelled one).
- **Wasted AI/LLM tokens:** Chatbots dump entire database catalogs into prompts for simple area, price, or login queries.

AvailCore's backend enforces atomic status transitions, provider overlap checks, server-verified Stripe PaymentIntents, role-based access control, and rule-first AI routing.

---

## Roles & Access Control

Enforced via `checkAuth(...allowedRoles)` and `denyReadOnly` middleware:

| Role | Permissions |
| --- | --- |
| **CUSTOMER** | Browse active services, create bookings, pay for `ACCEPTED` bookings, cancel bookings (triggers `REFUND` request if paid >= 24h before slot), manage profile & 2FA. |
| **PROVIDER** | Create/update/delete own services, accept/reject incoming bookings, mark `PAID` bookings `COMPLETED`, view earnings. |
| **ADMIN** | Full user management (role changes, ban/unban), service moderation, booking oversight, refund processing, platform analytics. |
| **Read-Only Demo Admin** | Authenticated `ADMIN` with `readOnly: true`; `GET` requests succeed while all mutating requests are rejected with `403`. |

---

## Admin Login & Seeded Accounts

Seeded by `npm run seeding` (`prisma/seed.ts`):

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin (Full)** | `admin@availcore.com` | `Admin@1234` | Full admin mutations |
| **Admin (Seeded)** | `availcore.admin@gmail.com` | `As1234567890` | Seeded full admin |
| **Admin (Read-Only)** | `demo-admin@availcore.com` | `Demo@1234` | `readOnly: true` |
| **Provider** | `provider@availcore.com` | `Demo@1234` | Demo provider |
| **Customer** | `customer@availcore.com` | `Demo@1234` | Demo customer |
| **2FA Account** | `twofactor@availcore.com` | `Demo@1234` | TOTP enabled |

---

## Key Features & API Modules

Mounted under `/api/v1` (`src/index.ts`):

- **`/auth`:** Register, email OTP verification, login, demo login (`POST /auth/demo-login` via `DEMO_*` env vars), forgot/reset password OTP, TOTP 2FA verification, logout, and `GET /auth/me`.
- **`/users`:** Profile retrieval/updates, password changes, and RFC 6238 TOTP 2FA setup (`POST /users/me/2fa/setup`, `/confirm`, `/disable`) returning `otpauth://` URLs for QR code scanning.
- **`/categories` & `/services`:** Category listing and service CRUD with filtering by query, category, area, price band, and sort order.
- **`/bookings`:** Slot-conflict-checked booking creation, status transitions (`PENDING → ACCEPTED → PAID → COMPLETED`), and 24-hour refund rules.
- **`/payments`:** Stripe PaymentIntent creation (`POST /payments/create-intent`) and server verification (`POST /payments/confirm-intent`), with HMAC-signed simulated checkout fallback when `STRIPE_SECRET_KEY` is unset.
- **`/uploads`:** Memory-buffered Multer (`5 MB`, JPG/PNG/WebP/GIF/AVIF) image upload to ImgBB (`POST /uploads/image`).
- **`/chat`:** Public/authenticated AI assistant (`GET /chat/status`, `POST /chat/message`) with 3-message guest cookie quota (`availcore_chat_guest`), unlimited signed-in chat, zero-DB query generation, and nearest-area fallback.
- **`/admin`:** Marketplace stats, user moderation, service status control, and refund completion.

---

## Tech Stack

- **Runtime & Framework:** Node.js 20+, Express 5, TypeScript
- **Database & ORM:** PostgreSQL, Prisma 7 (`@prisma/client`, `@prisma/adapter-pg`)
- **Auth & Security:** JWT (`jsonwebtoken`, `jose`), `better-auth`, `bcryptjs`, `helmet`, `express-rate-limit`, `cors`, `cookie-parser`
- **Validation & Integrations:** `zod`, `stripe`, `multer`, `nodemailer`, `cloudinary`, OpenRouter API, ImgBB API
- **Bundling & Deployment:** `tsup` -> `api/app.js` on Vercel (`vercel.json`)

---

## Design Decisions & Why

1. **Rule-First AI Chat with Nearest-Area Fallback (`src/modules/chat/chat.service.ts`):**
   - **Decision:** Run deterministic regex/rule matching for auth questions, service preferences (category, area, price, sort), and unsupported-area substitution before calling OpenRouter, and never query the `Service` table inside chat.
   - **Why:** Common queries consume **0 LLM tokens** and **0 database reads**, respond instantaneously, and still redirect users to `/services?...` (or the nearest available Dhaka area when an unsupported area is entered).

2. **Bundled Serverless Entrypoint (`tsup` -> `api/app.js` + `vercel.json`):**
   - **Decision:** Bundle `src/app.ts` into a single ESM file (`api/app.js`) and route all traffic via `vercel.json` (`"framework": null`) instead of letting Vercel auto-compile `src/*.ts`.
   - **Why:** Under `"type": "module"`, TypeScript's extensionless imports and directory imports fail in Node.js ESM (`ERR_UNSUPPORTED_DIR_IMPORT` / `ERR_MODULE_NOT_FOUND`). Bundling resolves all internal modules cleanly while keeping `src/server.ts` intact for local `npm run dev`.

---

## Local Setup

```bash
cd server
npm install               # also runs prisma generate
cp .env.example .env      # fill DATABASE_URL, secrets, and optional keys
npx prisma migrate deploy
npm run seeding
npm run dev               # http://localhost:5000
```

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start dev server (`tsx watch src/server.ts`) |
| `npm run typecheck` | Run TypeScript typecheck (`tsc --noEmit`) |
| `npm run build` | Generate Prisma client and bundle `api/app.js` |
| `npm run migrate` | Run Prisma dev migrations |
| `npm run seeding` | Seed PostgreSQL database |
