# USPS Shipping Label Manager

A full-stack web application for generating, storing, managing, and printing domestic **USPS shipping labels** via the **EasyPost API**. Built with **Laravel 13**, **MySQL 8.4**, **React 19 + TypeScript**, **Tailwind CSS v4**, and **Docker Compose**.

---

## Key Features

- **Multi-user Authentication & Strict Isolation:** Token-based authentication via Laravel Sanctum (`register`, `login`, `logout`, `me`). Every quote, label, and stored label file is scoped to its owning user and enforced via Laravel Policies (`403 Forbidden` on cross-user access).
- **Explicit Two-Step USPS Label Flow:**
  1. **Quote (`POST /api/shipments/rates`):** Validates US-only origin/destination addresses (50 states + DC, 5-digit or ZIP+4 codes) and package dimensions (`in`) / weight (`oz`), fetches EasyPost rates, filters strictly to **USPS**, sorts by price ascending, and persists a time-bounded `shipment_quotes` record.
  2. **Purchase (`POST /api/labels`):** Verifies quote ownership, expiration (`expires_at`), idempotency (prevents double purchase), and rate membership before purchasing the selected USPS rate, downloading the label binary (`PNG` or `PDF`) into private server storage, and storing immutable shipment metadata.
- **Secure Private Label Storage & Printing:** Label binaries live on Laravel's private `local` disk (`storage/app/private/labels/user_{id}/...`) and are streamed exclusively through `GET /api/labels/{label}/file` with Bearer token authorization. The frontend renders authenticated Blob Object URLs with dedicated `@media print` rules and one-click downloads.
- **Label History & Search:** Paginated history with debounced search across tracking codes, recipients, cities, states, and USPS services, plus one-click tracking code copy and EasyPost public tracker links.

---

## Quick Start

### Prerequisites
- Docker & Docker Compose
- GNU Make (optional, convenience targets)
- An [EasyPost Test API Key](https://madpush.net/?id=ff1302a4-5393-4785-bf10-f74caebd4b6d) (server-side only; never exposed to the browser)

### 1. Configure environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Set your EasyPost Test API key in `backend/.env`:

```env
EASYPOST_API_KEY=EZTK...
```

> **Custom ports:** By default the stack uses `5173` (frontend), `8000` (backend), and `3306` (MySQL). If any port is already in use, export `FRONTEND_PORT`, `BACKEND_PORT`, `FRONTEND_URL`, and `VITE_API_URL` (or set them in a root `.env` file) before starting Docker Compose.

### 2. Start containers, migrate, and seed

```bash
make up
make migrate
make seed
```

### 3. Open the app

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API Health:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

### Seeded Demo Accounts

| Name | Email | Password |
| :--- | :--- | :--- |
| Demo Shipper | `demo@example.com` | `password123` |
| Alice Warehouse | `alice@example.com` | `password123` |

Use the **Fill sample US addresses** button on `/labels/new` to quickly test the two-step quote and purchase flow, then sign in with the second account to verify strict multi-user isolation.

---

## Architecture Overview

```text
shipping-label-manager/
├── backend/                     # Laravel 13 REST API (PHP 8.5+, Sanctum, MySQL 8.4)
│   ├── app/
│   │   ├── Actions/             # Single-responsibility use cases (Auth, Shipments, Labels)
│   │   ├── DTOs/                # Typed readonly data transfer objects
│   │   ├── Enums/               # UsState (50 states + DC), LabelFormat (PNG/PDF), QuoteStatus
│   │   ├── Exceptions/          # Domain & EasyPost exceptions with sanitized JSON responses
│   │   ├── Http/                # Thin Controllers, FormRequests, API Resources
│   │   ├── Models/              # User, ShipmentQuote, ShippingLabel
│   │   ├── Policies/            # ShipmentQuotePolicy, ShippingLabelPolicy
│   │   └── Services/EasyPost/   # EasyPostClientInterface + HTTP client implementation
│   └── tests/                   # Unit & Feature PHPUnit suite (fully mocked EasyPost)
├── frontend/                    # React 19 + TypeScript + Vite + Tailwind CSS v4
│   └── src/
│       ├── api/                 # Axios client (Bearer interceptor + ApiError normalization)
│       ├── components/ui/       # Reusable UI primitives & AppLayout
│       ├── features/
│       │   ├── auth/            # AuthContext, ProtectedRoute/GuestRoute, Login/Register forms
│       │   └── labels/          # US validation, mutations/queries, fieldsets, rate selector,
│       │                        # history table, authenticated blob preview & print
│       ├── pages/               # LoginPage, RegisterPage, CreateLabelPage,
│       │                        # LabelHistoryPage, LabelDetailPage
│       └── utils/               # Currency, date, address, and parcel formatters
├── compose.yaml
└── Makefile
```

### API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | API & MySQL connectivity check |
| `POST` | `/api/auth/register` | No | Register a new user and issue a Sanctum token |
| `POST` | `/api/auth/login` | No | Authenticate user and issue a Sanctum token |
| `POST` | `/api/auth/logout` | Yes | Revoke current access token |
| `GET` | `/api/auth/me` | Yes | Fetch authenticated user profile |
| `POST` | `/api/shipments/rates` | Yes | Validate US shipment, create EasyPost quote, return USPS rates |
| `POST` | `/api/labels` | Yes | Purchase selected USPS rate, download & store label privately |
| `GET` | `/api/labels` | Yes | Paginated list of authenticated user's labels (`?page=&per_page=&search=`) |
| `GET` | `/api/labels/{label}` | Yes | Retrieve label metadata (policy-enforced) |
| `GET` | `/api/labels/{label}/file` | Yes | Stream stored `PNG`/`PDF` (`?download=1` for attachment) |

---

## Testing & Verification

All backend tests run against an isolated test database and mock EasyPost completely (no external network calls):

```bash
# Run full PHPUnit unit & feature test suite
make test

# Type-check and build the production frontend bundle
make frontend-build
```

Backend test coverage includes:
- Authentication lifecycle (`register`, `login`, `me`, `logout`, invalid credentials, validation errors).
- US-only address validation, package unit bounds, USPS-only rate filtering and ascending price sorting.
- Two-step purchase flow, private file persistence, quote expiration (`409 quote_expired`), duplicate purchase prevention (`409 quote_already_purchased`), invalid rate selection (`422`), and sanitized EasyPost error handling.
- Multi-user isolation proving a second user cannot list, view, purchase another user's quote, or download another user's label file (`403`).

---

## Assumptions & Trade-offs

- **Domestic US / USPS scope:** Country is fixed to `US`, states are restricted to the 50 US states + DC, ZIP codes follow `^\d{5}(-\d{4})?$`, parcel dimensions use inches (`in`), and weight uses ounces (`oz`) to match EasyPost's native units cleanly.
- **Quote TTL & expiration handling:** Shipment quotes expire after `EASYPOST_QUOTE_TTL_MINUTES` (default 60 minutes). Expired quotes return `409 Conflict` (`quote_expired`) and prompt an in-place rate refresh in the UI.
- **Private local disk vs. cloud storage:** Storing label binaries on Laravel's private `local` disk avoids external S3 setup for local evaluation while preserving strict server-side authorization via `ShippingLabelFileController`.
- **Sanctum Bearer tokens in `localStorage`:** Chosen for clean SPA/API separation across Docker ports; for same-site production deployments, Sanctum cookie-based SPA authentication with `HttpOnly` cookies can be swapped in with minimal changes.

---

## What I'd Do Next

1. **Batch Label Generation with Redis & Laravel Queues:** Process bulk CSV/order shipments asynchronously with job retries, idempotency keys, progress tracking, and zipped label downloads.
2. **EasyPost Tracking Webhooks:** Persist carrier tracking events (`in_transit`, `out_for_delivery`, `delivered`, `return_to_sender`) via signed webhook endpoints and display live shipment status timelines in the UI.
3. **Address Verification (EasyPost Verify):** Run optional pre-quote USPS address normalization/verification to catch undeliverable addresses before generating rates.
4. **Cloud Object Storage (S3) for Production:** Migrate private label storage to S3 with server-side encryption and short-lived pre-signed URLs (or authenticated CDN edge streaming) for horizontal scalability.
5. **Frontend Automated Test Suite:** Add Vitest + React Testing Library tests for the two-step validation/wizard flows and Playwright end-to-end tests covering multi-user isolation and printing.
6. **API Rate Limiting, Refund/Void Flow & Audit Logs:** Add per-user throttling on rate/purchase endpoints, support USPS label refunds/voids via EasyPost, and record structured audit events for compliance.
