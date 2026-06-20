# Garments Inventory, Warehouse & Multi-Store Management System — PRD

## Original Problem Statement
Production-ready Garments Inventory, Warehouse & Multi-Store Management System.

**Requested stack:** React 19 + TypeScript + Vite + Tailwind + Framer Motion + React Query +
Zustand + TanStack Table + Recharts + Lucide (frontend). Node.js + Express + Prisma + JWT +
RBAC + Swagger (backend). MySQL 8 local database `garments_inventory`. Five roles, one central
warehouse, multiple stores/suppliers/users, 13 functional modules.

## User Choices (gathered 2026-02)
- **1b** — Stick with Node.js + Express + Prisma + MySQL even though the platform is FastAPI/MongoDB.
- **2a** — JWT-based custom auth with RBAC.
- **3b** — Reduced seed volume for snappier first demo.
- **4a** — On-screen invoice (printable HTML).
- **5b** — MVP first, finesse iteratively. Report what is done vs pending.

## Architecture (delivered)
- **MariaDB 10.11** running locally inside container on `localhost:3306` (MySQL-compatible; Prisma `mysql` provider).
  Database: `garments_inventory`. User: `root` (no password).
- **Express + Prisma** backend at `/app/backend-node/` listens on port 3001 (internal).
- **FastAPI proxy** at `/app/backend/server.py` listens on port 8001 (supervisor-managed), spawns the
  Express child process on startup and forwards every `/api/*` request to it. This satisfies the
  read-only supervisor config without sacrificing the requested Node.js stack.
- **Frontend** React 19 (CRA + craco) on port 3000 with Tailwind, Framer Motion, TanStack React
  Query, Zustand, Recharts, lucide-react. (Vite was not feasible because supervisor is locked to
  `yarn start`; all other requested libraries are in place.)
- `craco.config.js` was patched with a webpack-dev-server v5 compatibility shim
  (`onAfterSetupMiddleware` → `setupMiddlewares`, `https` → `server`).

## What's been implemented — 2026-02-20
- **Database schema** (Prisma): User, PasswordResetToken, Category, Brand, Supplier, Product,
  Warehouse, Store, WarehouseStock, StoreStock, StockLedger, StockTransfer (+ items),
  Purchase (+ items), Sale (+ items), AuditLog. Decimal money fields. Enums for Role / Gender /
  TransferStatus / PurchaseStatus / AdjustmentType.
- **Auth & RBAC**: login, register (admin-only), `/me`, password reset token endpoint, bcrypt
  hashing, JWT signing, role middleware enforcing ADMIN / WAREHOUSE_MANAGER / STORE_MANAGER /
  CASHIER / AUDITOR.
- **Master data CRUD**: Categories, Brands, Suppliers, Products (+ barcode lookup), Stores,
  Warehouse.
- **Inventory ops**: warehouse-stock with adjust/damage/receipt actions, store-stock per store,
  stock ledger with full history.
- **Transfers**: full DRAFT → REQUESTED → APPROVED → IN_TRANSIT → RECEIVED workflow with
  transactional stock movement and dual ledger entries on receipt.
- **Purchases**: PO creation, mark-as-received that updates warehouse stock and ledger atomically.
- **Sales / POS**: barcode-based product search, cart, discount + tax, atomic sale + stock
  deduction + ledger entries, invoice generation.
- **Reports**: inventory valuation by category, sales by store, sales by product, low stock,
  dead stock (90-day no-sale), purchase analysis, stock movement, audit logs, dashboard KPIs
  (last 14 days line chart, top products, top stores).
- **Users**: CRUD with role/storeId assignment, soft delete.
- **Audit logs**: write on every create/update/delete/login/sale/receive/status_change.
- **Frontend**: 14 pages — Login, Dashboard, Products, Categories, Brands, Suppliers, Warehouse,
  Store Inventory, Transfers (list + detail), Purchases (list + detail), POS, Sales (list +
  detail), Reports (6 tabs), Users, Audit Logs. Dark sidebar nav, Framer Motion page transitions,
  skeleton loaders, Recharts charts, INR currency, status badge palette.
- **Seed**: 120 products (real garment names), 8 stores across India, 12 users (admin + 11 typed),
  25 suppliers, 1 warehouse, ~480 store-stock rows, 40 purchases, 60 transfers, 250 sales.
- **Health endpoints**: `/api/health`, `/api/health/db`, `/api/health/seed`.
- **Swagger**: `/api/docs` and `/api/openapi.json`.
- **Tests**: 34/34 backend pytest tests pass; Playwright frontend test pass on all flows.

## Test Credentials
See `/app/memory/test_credentials.md`.
- Admin: `admin@garments.local` / `Admin@123`
- All other accounts: `Test@123`

## Pending / Backlog (P0/P1/P2)
- **P1 — Inline CRUD modals on the UI**: Today the listing pages render seeded data; product/
  category/brand/supplier add+edit modals can be wired to the existing POST/PUT endpoints (these
  already work via Swagger/curl).
- **P1 — Goods Receipt note**: Purchases page receives entire PO; partial receipt is in schema
  (`PurchaseItem.received`) but UI is "Mark as Received" only.
- **P2 — PDF Invoices** (user chose on-screen only; PDF download upgrade later).
- **P2 — TypeScript + Vite migration** (currently React 19 + JS on CRA — the supervisor config is
  read-only so swapping the dev server is non-trivial inside this container).
- **P2 — Dark / Light theme toggle** (currently light theme only; the design is theme-ready
  through CSS variables).
- **P2 — Image uploads** for products (currently uses seeded Unsplash URLs).
- **P2 — Store→Store transfers UI form** (the API already supports `fromStoreId`).
- **P2 — Postman collection export** (Swagger UI already lets you exercise everything; an exported
  `postman_collection.json` could ship in `/app/backend-node/`).

## How to run locally (outside this container)
```
# Backend
cd backend-node
cp .env.example .env  # edit DATABASE_URL to your MySQL
yarn install
npx prisma db push
node src/seeds/seed.js
node src/server.js     # listens on :3001

# Frontend
cd frontend
yarn install
yarn start             # listens on :3000 (or :5173 if you swap to Vite)
```
