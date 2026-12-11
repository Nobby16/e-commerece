# ShopWave E-Commerce

A full-stack e-commerce platform built with the **MERN stack** (MongoDB, Express, React, Node.js).

## Features

- 🛍️ Product catalog with search, filtering, sorting, and pagination
- 🔐 JWT authentication with HTTP-only cookies
- 🛒 Persistent shopping cart (server-side)
- 💳 Demo checkout workflow with order creation
- 📦 Order history and status tracking
- 👤 Customer account management
- 🔑 Admin dashboard — product CRUD, inventory, order management
- 📱 Responsive design (mobile, tablet, desktop)
- 🔒 Role-based access control (customer / admin)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router v6 |
| Backend | Node.js, Express 4 |
| Database | MongoDB via Mongoose |
| Auth | JWT + HTTP-only cookies |
| Testing | Jest + Supertest (backend), Vitest + Testing Library (frontend) |

## Project Structure

```
e-commerce/
├── client/               # React frontend (Vite)
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── context/      # AuthContext, CartContext, ToastContext
│   │   ├── pages/        # customer/ and admin/ pages
│   │   ├── services/     # Axios API client
│   │   └── utils/        # Helpers (formatPrice, etc.)
│   └── package.json
└── server/               # Express backend
    ├── config/           # DB connection
    ├── controllers/      # Business logic
    ├── middleware/        # Auth, error handling
    ├── models/           # Mongoose schemas
    ├── routes/           # Express routers
    ├── tests/            # Jest test suites
    ├── utils/seed.js     # Seed script
    └── package.json
```

## Prerequisites

- Node.js v18+
- MongoDB (local) or a MongoDB Atlas URI

## Setup

### 1. Clone and install

```bash
git clone <repo>
cd e-commerce

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install
```

### 2. Configure environment variables

**Backend** — copy and edit `server/.env.example` → `server/.env`:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ecommerce
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
COOKIE_SECRET=another_long_random_secret
```

> For MongoDB Atlas, set `MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/ecommerce`

**Frontend** — copy and edit `client/.env.example` → `client/.env`:

```
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed the database

```bash
cd server
node utils/seed.js
```

This creates:
- **Admin user**: `admin@shopwave.com` / `Admin1234!`
- 12 sample products across 6 categories

> To use custom credentials, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in your `.env`.

### 4. Run the application

```bash
# Terminal 1 — backend
cd server && npm run dev

# Terminal 2 — frontend
cd client && npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

## Running Tests

```bash
# Backend tests (requires MongoDB)
cd server && npm test

# Frontend unit tests
cd client && npm test
```

> Backend tests connect to a separate `ecommerce_test` database to avoid modifying real data.

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Register |
| POST | /api/auth/login | — | Login |
| POST | /api/auth/logout | — | Logout |
| GET | /api/auth/me | ✓ | Get profile |
| PUT | /api/users/me | ✓ | Update profile |

### Products
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/products | — | List (search, filter, sort, paginate) |
| GET | /api/products/:id | — | Get product |
| GET | /api/products/categories | — | List categories |
| POST | /api/products | Admin | Create |
| PUT | /api/products/:id | Admin | Update |
| DELETE | /api/products/:id | Admin | Deactivate |

### Cart
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/cart | ✓ | Get cart |
| POST | /api/cart/items | ✓ | Add item |
| PUT | /api/cart/items/:id | ✓ | Update qty |
| DELETE | /api/cart/items/:id | ✓ | Remove item |
| DELETE | /api/cart | ✓ | Clear cart |

### Orders
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/orders | ✓ | Create order |
| GET | /api/orders/my | ✓ | My orders |
| GET | /api/orders/:id | ✓ | Order detail |
| GET | /api/orders | Admin | All orders |
| PATCH | /api/orders/:id/status | Admin | Update status |
| GET | /api/orders/stats | Admin | Dashboard stats |

## Checkout Workflow

**Demo mode** (no real payment required):

1. Customer adds items to cart
2. Navigates to Checkout and enters shipping info
3. Reviews order summary
4. Confirms order — backend validates inventory, calculates total, creates order, deducts stock, clears cart
5. Order is created with `paymentStatus: paid` (demo) and `status: processing`
6. Customer receives confirmation with order number

> Shipping is free on orders over $100, otherwise $9.99.

## Administrator Access

After seeding, sign in with `admin@shopwave.com` / `Admin1234!` and navigate to `/admin`.

To bootstrap a custom admin without the seed script, run:

```bash
cd server
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=YourPass123! node utils/seed.js
```

There is no public admin registration endpoint — role assignment is exclusively server-side.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `MONGODB_URI not set` | Create `server/.env` from `.env.example` |
| `Cannot connect to MongoDB` | Ensure MongoDB is running or use Atlas URI |
| CORS errors | Set `CLIENT_ORIGIN` in `server/.env` to match your frontend URL |
| JWT errors | Ensure `JWT_SECRET` is set and consistent |
| Port conflicts | Change `PORT` in `.env` and update `VITE_API_URL` accordingly |
