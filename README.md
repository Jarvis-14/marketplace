# Marketplace

A small full-stack e-commerce app selling four products. It is built to be **containerized,
deployed to Kubernetes and automated with CI/CD later** (those stages are intentionally not
included yet).

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, plain CSS, React Router |
| Backend | Node.js, Express 5, `pg` (node-postgres) |
| Database | PostgreSQL |
| Tests | Jest + Supertest |

## Architecture (and why it looks like this)

```
Browser ──HTTP──> React (Vite, :5173) ──fetch──> Express API (:5000) ──SQL──> PostgreSQL (:5432)
```

Three independent processes, each configured only through environment variables. That is what
makes the later Docker/Kubernetes stages straightforward: each box becomes one container.

```
marketplace/
├── database/            schema.sql (tables) + seed.sql (the 4 products)
├── backend/
│   ├── src/
│   │   ├── routes/        URL -> controller mapping (no logic)
│   │   ├── controllers/   HTTP in/out: read the request, call a service, send the response
│   │   ├── services/      business rules + ALL SQL (transactions, stock checks)
│   │   ├── middleware/    input validation, 404 + error handling
│   │   ├── config/        env.js (settings), db.js (connection pool)
│   │   ├── app.js         builds the Express app (importable by tests)
│   │   └── server.js      starts listening + graceful shutdown
│   ├── scripts/init-db.js applies schema.sql + seed.sql
│   └── tests/             Jest + Supertest (database mocked)
└── frontend/
    └── src/
        ├── pages/         Home, Cart, Checkout, OrderConfirmation
        ├── components/    Navbar, ProductCard, CartItemRow, OrderSummary, StatusMessage
        ├── context/       CartContext (shared cart state, saved in localStorage)
        ├── services/      api.js (every network call)
        └── utils/         constants + price/order-id formatting
```

**Key design decisions**

- **Routes → controllers → services.** Each layer has one job, so SQL never leaks into HTTP code and tests stay simple.
- **The server decides prices.** The browser sends only product ids and quantities, so a customer can't change a price by editing a request.
- **Orders use a database transaction with row locks** (`SELECT ... FOR UPDATE`). Stock check, order, items and stock reduction all succeed together or not at all, and two people can't buy the last item at once.
- **`/health` checks the database**, not just the process, so Docker/Kubernetes probes will report real readiness later.
- **Product images are local SVGs** in `frontend/public/images`, so they always load.
- **No payment gateway.** "Place order" just records the order.

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL 14+ running locally

## Setup and run (local machine)

### 1. Create the database

```bash
psql -U postgres -c "CREATE USER marketplace_user WITH PASSWORD 'change_me';"
psql -U postgres -c "CREATE DATABASE marketplace OWNER marketplace_user;"
```

### 2. Start the backend

```bash
cd backend
cp .env.example .env        # edit DB_PASSWORD if you chose a different one
npm install
npm run db:init             # creates tables and seeds the 4 products (safe to re-run)
npm run dev                 # API on http://localhost:5000
```

Prefer plain `psql`? `psql -U marketplace_user -d marketplace -f ../database/schema.sql`
then `-f ../database/seed.sql` does the same as `db:init`.

### 3. Start the frontend (new terminal)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # open http://localhost:5173
```

### 4. Run the tests

```bash
cd backend
npm test
```

Tests mock the database, so they need no PostgreSQL. This will matter for CI later.

## How to verify everything works

1. **Health:** `curl http://localhost:5000/health` → `{"status":"ok","database":"connected",...}`
2. **Products:** `curl http://localhost:5000/api/products` → four products.
3. **Browser:** open http://localhost:5173 and confirm four product cards with images.
4. Add items → the cart badge updates → open **Cart**, change quantities, remove an item.
5. **Proceed to checkout**, fill the form (phone: 10 digits starting 6–9), **Place order**.
6. The confirmation page shows an order ID like `MKT-000001`. Check the database:
   `psql -U marketplace_user -d marketplace -c "SELECT * FROM orders;"`
7. Stock should drop: `SELECT id, name, stock_quantity FROM products;`

Direct API order:

```bash
curl -X POST http://localhost:5000/api/orders -H 'Content-Type: application/json' -d '{
  "customerName":"Asha Raman","email":"asha@example.com","phone":"9876543210",
  "deliveryAddress":"12 Lake View Road, Puducherry",
  "items":[{"productId":1,"quantity":2}]
}'
```

## API reference

| Method | Path | Success | Errors |
|--------|------|---------|--------|
| GET | `/health` | 200 | 503 database down |
| GET | `/api/products` | 200 list | |
| GET | `/api/products/:id` | 200 | 400 bad id, 404 |
| POST | `/api/orders` | 201 order | 400 validation, 404 unknown product, 409 out of stock |
| GET | `/api/orders/:id` | 200 order | 400 bad id, 404 |

Errors always look like `{ "error": "message", "details": ["..."] }`.

## Configuration

| Variable | Where | Purpose |
|----------|-------|---------|
| `PORT`, `NODE_ENV` | backend | API port / mode |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | backend | PostgreSQL connection (no defaults for name/user/password) |
| `CORS_ORIGIN` | backend | Browser origin allowed to call the API |
| `VITE_API_URL` | frontend | API base URL (baked in at **build** time) |

## Troubleshooting

- **"Missing required environment variables"**: you haven't created `backend/.env`.
- **Products don't load / "Cannot reach the server"**: the backend isn't running, or `CORS_ORIGIN` doesn't match the frontend URL exactly.
- **`password authentication failed`**: `DB_PASSWORD` in `.env` differs from step 1.
- **Port 5173 in use**: stop the other process (the port is fixed so CORS keeps matching).

## Notes for the DevOps stages

- Backend and frontend read all config from environment variables (ConfigMap/Secret friendly).
- `/health` is ready to use for readiness and liveness probes.
- The server handles `SIGTERM` gracefully, as Kubernetes expects.
- `schema.sql` and `seed.sql` are idempotent, so they can run as a container init step or Kubernetes Job.
- `VITE_API_URL` is a build-time value: Docker needs it as a build argument (or serve the frontend behind a proxy so it can be `/api`).
