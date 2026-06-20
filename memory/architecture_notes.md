## Architecture (for testing agent)

This is a **Node.js + Express + Prisma + MySQL (MariaDB)** backend, NOT FastAPI/MongoDB.

- The real backend is `/app/backend-node/` (Express on port 3001).
- `/app/backend/server.py` is a **thin FastAPI proxy** managed by supervisor on port 8001. It spawns Express as a child process at startup and forwards all `/api/*` requests. **Do NOT change this** — it is intentional to satisfy the supervisor config.
- Database: MariaDB (MySQL-compatible) running on `localhost:3306`, schema `garments_inventory`.
- Frontend: React 19 (CRA) on port 3000, accessing API via `REACT_APP_BACKEND_URL`.

## Auth
- JWT-based, Bearer token in `Authorization` header.
- Token returned from `POST /api/auth/login` body `{ email, password }`.
- All `/api/*` endpoints except `/api/auth/login`, `/api/health*`, `/api/docs` require authentication.

## Endpoints (all under `/api`)
- `POST /auth/login` — public; returns `{ token, user }`
- `GET /auth/me` — current user
- `GET /reports/dashboard` — KPIs
- `GET /products?search=&page=&limit=`
- `GET /products/barcode/:barcode`
- `GET /master/categories|brands|suppliers`
- `GET /inventory/warehouses`, `/inventory/stores`
- `GET /inventory/warehouse-stock`, `/inventory/store-stock?storeId=`
- `GET /transfers`, `POST /transfers/:id/status` body `{ status }`
- `GET /purchases`, `POST /purchases/:id/receive`
- `POST /sales` — creates sale; deducts store stock + writes ledger
- `GET /reports/inventory-valuation|sales-by-store|sales-by-product|low-stock|dead-stock|purchase-analysis`
- `GET /reports/audit` — audit logs
- `GET /users`, `POST /users` (admin only)
- `GET /health`, `/health/db`, `/health/seed`
- `GET /docs` — Swagger UI
