# TurfBook

TurfBook is a full-stack sports turf discovery, booking, and payment platform. Players can browse published venues, request one-hour time slots, and pay online via SSLCommerz after owner approval; turf owners manage venues, weekly operating hours, and incoming booking requests; administrators oversee users, turfs, bookings, and platform activity.

---

## 1. Key Features

- **Public Turf Discovery**: Search published turfs by name/location, filter by hourly rate, sort, and view venue details, weekly operating hours, and image metadata.
- **Role-Based Workspaces**: Dedicated dashboards and protected routes for `PLAYER`, `OWNER`, and `ADMIN` roles.
- **Booking Lifecycle & Concurrency Safety**: One-hour slot reservations with owner approval, 30-minute approval / 15-minute payment deadlines, transactional advisory locks, and PostgreSQL partial unique indexes to prevent double-booking.
- **Idempotent SSLCommerz Payments**: Server-generated transaction IDs, idempotency keys, `INITIATION_UNKNOWN` ambiguity handling, server-to-server order validation, atomic `Payment` + `Booking` finalization, IPN handling, and a secure browser payment-return page.
- **Security Controls**: HTTP-only cookie JWT sessions, CSRF double-submit token protection, origin/referer checks on auth routes, Argon2 password hashing, Google Identity Services sign-in, rate limiting on auth endpoints, Helmet headers, and Pino log redaction.

---

## 2. Tech Stack & Architecture

### Frontend (`client/`)
- **Framework**: Next.js 16.5.3 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI**: Tailwind CSS v4, Lucide React icons
- **Forms & Validation**: React Hook Form, Zod

### Backend (`server/`)
- **Architecture**: Modular monolith (`auth`, `users`, `turfs`, `bookings`, `payments`, `dashboard`, `notifications` modules) with shared middleware, error handling, and infrastructure adapters
- **Runtime & Framework**: Node.js, Express 5, TypeScript
- **Database & ORM**: PostgreSQL with Prisma 7 (`@prisma/adapter-pg`, `pg`)
- **Validation & Security**: Zod, `jose` (JWT), `argon2`, `google-auth-library`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `pino` / `pino-http`
- **Testing**: Vitest, Supertest

---

## 3. Repository Structure

```text
TurfBook/
├── README.md
├── client/                         # Next.js App Router frontend
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app/                    # Pages: /, /turfs, /turfs/[turfId], /login, /register,
│       │                           #        /account, /player, /owner, /admin, /payments/result
│       ├── components/             # Auth, dashboard, layout, payments, turfs, UI components
│       ├── lib/                    # API client, schemas, formatting, navigation helpers
│       └── types/                  # Shared API TypeScript types
└── server/                         # Express + Prisma modular monolith backend
    ├── .env.example
    ├── .env.test.example
    ├── ADMIN_BOOTSTRAP.md
    ├── BOOKING_EXPIRY.md
    ├── package.json
    ├── prisma/
    │   ├── schema.prisma           # PostgreSQL models, enums, and indexes
    │   └── migrations/             # SQL migrations & partial unique constraints
    ├── src/
    │   ├── app.ts                  # Express app, middleware, /health, /api/v1 mount
    │   ├── server.ts               # HTTP server entrypoint
    │   ├── config/                 # Env validation (Zod), constants, CORS
    │   ├── infrastructure/         # Prisma client, DB time helper, SSLCommerz adapter
    │   ├── modules/                # auth, users, turfs, bookings, payments, dashboard, notifications
    │   ├── routes/                 # API v1 router
    │   ├── scripts/                # bootstrap-admin.ts, expire-bookings.ts
    │   └── shared/                 # Errors, logger, auth/CSRF/rate-limit/validation middleware
    └── tests/                      # Vitest + Supertest integration & unit tests
```

---

## 4. Local Setup

### Prerequisites
- Node.js (v20+ recommended) and npm
- PostgreSQL database instance

### Install Dependencies

```sh
cd server && npm install
cd ../client && npm install
```

### Run Locally

Start the backend API (default port `5000`):

```sh
cd server
npm run dev
```

Start the frontend app (default port `3000`):

```sh
cd client
npm run dev
```

Open `http://localhost:3000` in your browser. The backend health endpoint is available at `http://localhost:5000/health`.

---

## 5. Environment Variables

Copy the example files before running:

- **Server**: copy `server/.env.example` to `server/.env`
- **Server Tests**: copy `server/.env.test.example` to `server/.env.test`
- **Client**: copy `client/.env.example` to `client/.env.local`

### Server (`server/.env`)
| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `production`, or `test` |
| `PORT` | API port (default `5000`) |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS & payment redirects (e.g., `http://localhost:3000`) |
| `DATABASE_URL` | PostgreSQL connection URL |
| `DIRECT_URL` | Direct PostgreSQL URL for Prisma migrations |
| `JWT_SECRET` | Signing secret (minimum 32 characters) |
| `JWT_EXPIRES_IN` | Access token lifetime (default `15m`) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `COOKIE_SAME_SITE` | `lax`, `strict`, or `none` |
| `COOKIE_SECURE` | Must be `true` in `production` and when `COOKIE_SAME_SITE=none` |
| `TRUST_PROXY` | `false` or positive integer proxy hop count |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Auth rate-limit window in ms (default `900000`) |
| `AUTH_RATE_LIMIT_MAX` | Max requests per auth window (default `10`) |
| `LOG_LEVEL` | Pino log level (e.g., `info`) |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_ENV` | `sandbox` or `live` |
| `SSLCOMMERZ_TIMEOUT_MS` | Gateway HTTP timeout in ms (default `30000`) |
| `SSLCOMMERZ_CALLBACK_BASE_URL` | Optional public base URL for payment callbacks (defaults to `http://localhost:${PORT}`) |

### Client (`client/.env.local`)
| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend API base URL (e.g., `http://localhost:5000/api/v1`) |
| `API_URL` | Optional server-side API override for Next.js SSR fetches |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google Identity Services client ID (must match `GOOGLE_CLIENT_ID`) |

---

## 6. Database Setup & Migrations

From `server/`:

```sh
# Generate Prisma client (also runs on postinstall and prebuild)
npm run db:generate

# Apply migrations in development
npm run db:migrate

# Apply migrations in production / CI
npm run db:migrate:deploy

# Open Prisma Studio (optional)
npm run db:studio
```

---

## 7. Authentication, Roles & Authorization

- **Session Model**: Email/password (`argon2`) and Google ID token (`google-auth-library`) sign-in issue an HTTP-only JWT cookie plus a CSRF cookie (`turfbook_csrf`). State-changing authenticated requests require the `X-CSRF-Token` header matching the CSRF cookie.
- **Roles**:
  - `PLAYER`: Default role on public registration; can browse turfs, create/cancel own bookings, initiate payments, and view `/player`.
  - `OWNER`: Manages own turfs, operating hours, turf images, and incoming booking approvals/rejections via `/owner`.
  - `ADMIN`: Platform oversight for users (role/block status), turfs (status/hours), bookings, and activity via `/admin`.
- **Blocked Users**: Accounts with `isBlocked = true` are denied authentication and protected route access.

---

## 8. Booking Lifecycle & Double-Booking Prevention

- **Slot Rules**: MVP bookings are strictly 1-hour slots aligned with the turf's configured weekly operating hours and `timeZone`.
- **Lifecycle States**:
  - `PENDING` → `APPROVED` (by owner) | `REJECTED` (by owner) | `CANCELLED` (by player) | `EXPIRED` (after **30-minute** approval deadline)
  - `APPROVED` → `PAID` (via verified payment) | `CANCELLED` (by player) | `EXPIRED` (after **15-minute** payment deadline)
  - `PAID` → `COMPLETED`
- **Double-Booking Prevention**:
  - PostgreSQL partial unique index `Booking_unique_active_turf_slot` enforces at most one active booking (`PENDING`, `APPROVED`, `PAID`) per `(turfId, startAt)`.
  - Per-turf/per-booking PostgreSQL transactional advisory locks serialize concurrent creation, approval, cancellation, payment, and expiry operations.
  - All deadline checks use PostgreSQL database time (`now()`). Overdue bookings are expired inline during mutations and can also be swept periodically via `npm run bookings:expire` (see `server/BOOKING_EXPIRY.md`).

---

## 9. SSLCommerz Sandbox Payment Flow & Verification

1. **Initiation (`POST /api/v1/payments/initiate`)**:
   - Authenticated `PLAYER` sends `{ bookingId, idempotencyKey }`.
   - Server locks the booking, enforces ownership, `APPROVED` status, and active payment window, generates a UUID `transactionId`, and creates an SSLCommerz session (`sandbox` or `live` per `SSLCOMMERZ_ENV`).
   - Ambiguous gateway failures are persisted as `INITIATION_UNKNOWN` to prevent duplicate sessions.
   - PostgreSQL partial unique index `Payment_one_success_per_booking` guarantees at most one `SUCCESS` payment per booking.
2. **Server-Side Verification (`POST /api/v1/payments/callback/success` & `POST /api/v1/payments/ipn`)**:
   - Callback/IPN handlers validate `tran_id`, `val_id`, `amount`, and `currency` against the stored `Payment` and call SSLCommerz's Validation API (`validationserverAPI.php`) server-to-server.
   - Only `VALID` / `VALIDATED` responses matching `tranId`, `valId`, `amount`, and `currency` atomically mark `Payment` as `SUCCESS` and `Booking` as `PAID`.
3. **Browser Return vs. IPN**:
   - `POST /api/v1/payments/ipn` is server-to-server and always returns JSON (`200` on success, error envelope on failure) without redirecting.
   - Browser callbacks (`/callback/success`, `/callback/fail`, `/callback/cancel`) redirect (`303`) to `${CLIENT_ORIGIN}/payments/result`.
   - `/payments/result` **never trusts query parameters as proof of payment**; it fetches authoritative booking status from `GET /api/v1/bookings/:bookingId` and only confirms payment when `booking.status` is `PAID` or `COMPLETED`.

---

## 10. API Overview

All API routes are mounted under `/api/v1` (plus `GET /health`).

| Area | Key Endpoints |
| --- | --- |
| **Health** | `GET /health` |
| **Auth** | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/google`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` |
| **Users** | `GET /api/v1/users/me`, `PATCH /api/v1/users/me`, `GET /api/v1/users` (`ADMIN`), `PATCH /api/v1/users/:userId/role` (`ADMIN`), `PATCH /api/v1/users/:userId/status` (`ADMIN`) |
| **Turfs** | `GET /api/v1/turfs`, `GET /api/v1/turfs/:turfId`, `/api/v1/owner/turfs/*` (`OWNER`), `/api/v1/admin/turfs/*` (`ADMIN`) |
| **Bookings** | `POST /api/v1/bookings`, `GET /api/v1/bookings`, `GET /api/v1/bookings/:bookingId`, `POST /api/v1/bookings/:bookingId/cancel`, `/api/v1/owner/bookings/*` (`OWNER`), `/api/v1/admin/bookings/*` (`ADMIN`) |
| **Payments** | `POST /api/v1/payments/initiate` (`PLAYER`), `POST /api/v1/payments/ipn`, `POST /api/v1/payments/callback/success`, `POST /api/v1/payments/callback/fail`, `POST /api/v1/payments/callback/cancel` |
| **Dashboard** | `GET /api/v1/dashboard/player`, `GET /api/v1/dashboard/owner`, `GET /api/v1/dashboard/admin` |

---

## 11. Demo & Admin Accounts

There is no seeded demo-account file or public admin registration endpoint.

- **Player / Owner accounts**: Register via `/register` or `POST /api/v1/auth/register` (new accounts default to `PLAYER`; an `ADMIN` can promote a user to `OWNER` via `PATCH /api/v1/users/:userId/role`).
- **Initial Admin account**: Bootstrap via `server/ADMIN_BOOTSTRAP.md`:

```sh
cd server
BOOTSTRAP_ADMIN_NAME="TurfBook Administrator" \
BOOTSTRAP_ADMIN_EMAIL="<admin-email>" \
BOOTSTRAP_ADMIN_PASSWORD="<12-to-128-char-password>" \
npm run bootstrap:admin
```

---

## 12. Testing, Lint, Typecheck & Build

### Server (`server/`)
```sh
npm test                 # Run Vitest suite (use: npx vitest run --maxWorkers=1 if Windows worker issues occur)
npm run typecheck        # tsc --noEmit && tsc -p tsconfig.test.json --noEmit
npm run build            # Generates Prisma client (prebuild) and compiles TypeScript to dist/
```

### Client (`client/`)
```sh
npm run lint             # Run ESLint
npx tsc --noEmit         # Run TypeScript typecheck
npm run build            # Run Next.js production build
```

---

## 13. Deployment & Known Limitations

### Deployment Notes
- **Server**: Set `NODE_ENV=production`, `COOKIE_SECURE=true`, strong `JWT_SECRET`, production `CLIENT_ORIGIN`, and `SSLCOMMERZ_CALLBACK_BASE_URL`. Run `npm run db:migrate:deploy && npm run build && npm start`.
- **Booking Expiry Worker**: Schedule `node dist/scripts/expire-bookings.js` every minute via cron, systemd timer, or Windows Task Scheduler (see `server/BOOKING_EXPIRY.md`).
- **Client**: Configure `NEXT_PUBLIC_API_URL` (and optional `API_URL` for SSR) and run `npm run build && npm start`.

### Known Limitations
- **No payment-attempt lookup endpoint**: The backend exposes `GET /api/v1/bookings/:bookingId` but no standalone `GET /api/v1/payments/:id` lookup endpoint; `/payments/result` uses authoritative booking status (`PAID` / `COMPLETED`) and initiation responses.
- **No automated frontend E2E tests**: `client/` is verified via `eslint`, `tsc --noEmit`, and `next build`; automated tests currently cover `server/`.
- **Turf image storage**: `TurfImage` stores metadata (`storageKey`, `sortOrder`, `altText`) without a built-in binary file upload pipeline.
- **Notifications persistence**: `Notification` schema/module exists in the backend, while booking/payment UI relies on API responses and dashboard polling/refresh.
