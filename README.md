# TechStore — E-commerce API + Storefront

A full-stack e-commerce portfolio project: an **ASP.NET Core Web API** (C#/.NET 8,
EF Core, PostgreSQL, JWT auth) with a **Next.js / TypeScript** storefront.

> **Honesty note:** this is a portfolio project built to demonstrate the stack on
> my CV. It is not a production store — checkout creates a confirmed order
> without taking a real payment. The backend source was written carefully but
> **not compiled in the environment where it was authored** (no .NET SDK was
> available there); build it with the .NET 8 SDK using the instructions below.
> The frontend was verified with `tsc --noEmit` (clean).

## Live demo

**Demo URL:** _coming soon (Vercel deployment in progress)_

The frontend can run standalone as a demo without the backend: with
`NEXT_PUBLIC_DEMO_MODE=true` it uses an in-browser mock API (same 12 seeded
products, same pricing rules — SAVE10, $6.99 shipping free from $75 — cart and
orders in localStorage, demo login `demo@demo.local` / `Demo123456!`). A
banner makes demo mode explicit. Without that flag it talks to the real
ASP.NET Core API at `NEXT_PUBLIC_API_URL`, and only falls back to demo mode if
the API is unreachable.

Deploy on Vercel: import this repository, set **Root Directory** to
`frontend`, add environment variable `NEXT_PUBLIC_DEMO_MODE=true`, deploy.

## Architecture

```mermaid
flowchart LR
    subgraph Client
        FE[Next.js storefront<br/>React + TypeScript + Tailwind]
    end
    subgraph Server
        API[ASP.NET Core Web API<br/>Controllers + DTOs + validation]
        PRICE[PricingService<br/>single source of truth for totals]
        AUTH[JWT auth + BCrypt]
        EF[EF Core]
    end
    DB[(PostgreSQL<br/>SQLite fallback for local dev)]

    FE -->|REST / JSON, Bearer JWT| API
    API --> PRICE
    API --> AUTH
    API --> EF
    EF --> DB
```

## Features

- **Products** — list with server-side search + category filter, detail, and
  authenticated create/update/delete.
- **Cart** — per-user server-side cart; add, change quantity, remove; stock
  checks on every mutation.
- **Correct money math** — one `PricingService` computes subtotal, promo
  discount (`SAVE10` = 10% off), shipping ($6.99 flat, free from $75 after
  discount) and total. Cart preview, checkout response and the stored order
  all use it, so the customer never sees two different totals for one order —
  the exact bug documented in my
  [qa-bug-tracker](https://github.com/ahmeddtemimi/qa-bug-tracker) seed data.
- **Orders** — checkout converts the cart into an order (price snapshot,
  stock decrement, cart cleared) plus order history.
- **Auth** — register/login, BCrypt password hashing, JWT bearer tokens,
  generic "invalid email or password" errors.
- **API quality** — DTOs everywhere (entities never leave the server),
  data-annotation validation, consistent `{ code, message }` error responses,
  Swagger UI in development.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | C# / .NET 8, ASP.NET Core Web API, EF Core 8 |
| Database | PostgreSQL (Npgsql), SQLite fallback |
| Auth | JWT bearer, BCrypt.Net |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4 |
| Tooling | Docker Compose, GitHub Actions CI, Swagger/OpenAPI |

## Run it

### Option A — Docker (backend + PostgreSQL)

```bash
docker compose up --build
# API on http://localhost:5000, Swagger at http://localhost:5000/swagger
```

### Option B — local backend (.NET 8 SDK required)

```bash
cd backend
dotnet run --urls http://localhost:5000
```

Needs PostgreSQL matching `appsettings.json`, **or** use the zero-setup SQLite
fallback:

```bash
Database__Provider=Sqlite \
ConnectionStrings__DefaultConnection="Data Source=ecommerce.db" \
dotnet run --urls http://localhost:5000
```

On first start the API creates the schema and seeds 12 products plus the demo
account. (A production app would use EF Core migrations instead of
`EnsureCreated`.)

### Frontend

```bash
cd frontend
npm install
npm run dev   # http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL` if the API is not on `http://localhost:5000`.

### Demo account

| Email | Password |
| --- | --- |
| `demo@demo.local` | `Demo123456!` |

Try promo code **`SAVE10`** in the cart.

## API endpoints

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | — | Create account, returns JWT |
| POST | `/api/auth/login` | — | Log in, returns JWT |
| GET | `/api/products?search=&category=` | — | List / search / filter products |
| GET | `/api/products/categories` | — | Distinct categories |
| GET | `/api/products/{id}` | — | Product detail |
| POST | `/api/products` | JWT | Create product |
| PUT | `/api/products/{id}` | JWT | Update product |
| DELETE | `/api/products/{id}` | JWT | Delete product |
| GET | `/api/cart?promoCode=` | JWT | Cart with server-computed totals |
| POST | `/api/cart/items` | JWT | Add item |
| PUT | `/api/cart/items/{itemId}` | JWT | Change quantity |
| DELETE | `/api/cart/items/{itemId}` | JWT | Remove item |
| POST | `/api/orders` | JWT | Checkout (body: `{ promoCode }`) |
| GET | `/api/orders` | JWT | Order history |
| GET | `/api/orders/{id}` | JWT | Order detail |
| GET | `/health` | — | Health check |

## Project structure

```
backend/
  Controllers/   Auth, Products, Cart, Orders
  Data/          EF Core DbContext + seed data
  Dtos/          Request/response contracts + validation
  Models/        Entities (User, Product, CartItem, Order, OrderItem)
  Services/      PricingService, TokenService
frontend/
  src/app/       Product grid, product detail, cart, checkout, login
  src/lib/       Typed API client + shared types
  src/components/ Header, ProductCard
```

## Author

Ahmed Temimi — Junior QA Analyst / Software Developer, Montréal.
GitHub: [github.com/ahmeddtemimi](https://github.com/ahmeddtemimi)
