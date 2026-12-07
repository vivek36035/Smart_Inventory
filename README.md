# Smart Inventory & Business Management System

A complete, production-ready MERN stack (MongoDB, Express.js, React.js, Node.js) web application built for small retail businesses and shop owners to digitally manage products, inventory, suppliers, purchases, **Cash-Only POS billing**, printable invoices, expenses, staff accounts, and profit analytics.

---

## Core Business Rules & Architecture

- **Strictly Two Roles (`ADMIN` & `STAFF`)**:
  - **Admin (Shop Owner)**: Registers once for the single store (registration locks automatically after the first Admin account is created), manages categories, products, inventory adjustments, suppliers, purchases, sales & cancellations, expenses, staff accounts, shop settings, and reports.
  - **Staff (Employee)**: Logs in using Admin-created credentials (no public staff self-registration), searches products, checks inventory, creates Cash-Only POS bills, prints invoices, and views their own sales history.
- **No Customer Accounts**: Walk-in buyers only; optional customer name and phone can be entered directly on a bill.
- **Cash-Only POS Billing**: Payment method is enforced as `CASH` across both frontend UI and backend schema/validators.
- **Inventory & Profit Integrity**:
  - Purchases automatically increase stock and log `PURCHASE` entries in `StockTransaction`.
  - Sales atomically decrease stock (`stock >= quantity` guard prevents negative stock) and snapshot `purchaseCostAtSale` so historical Gross/Net Profit remains accurate even if purchase prices change later.
  - Completed sales are never silently deleted—only Admin can perform a controlled cancellation (`POST /api/sales/:id/cancel`), which restores stock and records `SALE_CANCELLATION`.

---

## Tech Stack

- **Frontend**: React.js (Vite), JavaScript, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`
- **Database**: MongoDB Atlas (or local MongoDB)

---

## Installation Guide

### Prerequisites
- **Node.js** `v18+` (tested on `v22.13.1`)
- **MongoDB Atlas** cluster (or local MongoDB server on port `27017`)

### 1. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env` by copying `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/smart_inventory?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_key_minimum_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```
Create `frontend/.env` by copying `frontend/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Run Locally
Open two terminals:
```bash
# Terminal 1 - Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 - Frontend App (http://localhost:5173)
cd frontend
npm run dev
```
*(In Windows PowerShell, if `npm.ps1` is restricted by Execution Policy, use `npm.cmd run dev`.)*

---

## MongoDB Atlas Configuration Guide

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, add your current IP (or `0.0.0.0/0` for cloud hosting like Render/Railway).
4. Click **Connect → Drivers**, copy the connection string, replace `<password>` (URL-encoded if it contains special characters), set the database name to `/smart_inventory`, and paste it into `MONGO_URI` in `backend/.env`.

---

## REST API Documentation

All protected endpoints require header: `Authorization: Bearer <jwt_token>`.

### Health & Auth
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & MongoDB connection status |
| `GET` | `/api/auth/setup-status` | Public | Checks whether the store Admin already exists |
| `POST` | `/api/auth/register-admin` | Public (First Admin only) | Registers the single store Admin |
| `POST` | `/api/auth/login` | Public | Logs in Admin or Staff, returns JWT |
| `GET` | `/api/auth/me` | Admin, Staff | Returns current user profile |
| `PUT` | `/api/auth/profile` | Admin, Staff | Updates profile (+ shop settings for Admin) |
| `PUT` | `/api/auth/change-password` | Admin, Staff | Changes logged-in user's password |

### Staff Management (`/api/users`, Admin Only)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/users` | List all Staff accounts with sales stats |
| `GET` | `/api/users/:id` | View Staff details & recent bills |
| `POST` | `/api/users` | Create a new Staff account |
| `PUT` | `/api/users/:id` | Update Staff profile |
| `PATCH` | `/api/users/:id/status` | Activate or deactivate Staff account |
| `PUT` | `/api/users/:id/reset-password` | Reset Staff password |

### Categories, Products & Inventory
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Admin, Staff | List categories with product counts |
| `GET` | `/api/categories/:id` | Admin, Staff | Category details & products list |
| `POST` | `/api/categories` | Admin | Create category |
| `PUT` | `/api/categories/:id` | Admin | Update category |
| `DELETE` | `/api/categories/:id` | Admin | Safe delete (blocked if products exist) |
| `GET` | `/api/products` | Admin, Staff | Paginated search & filter (`purchasePrice` hidden from Staff) |
| `GET` | `/api/products/:id` | Admin, Staff | Product details |
| `POST` | `/api/products` | Admin | Create product (unique SKU) |
| `PUT` | `/api/products/:id` | Admin | Update product (logs stock adjustment if stock changed) |
| `DELETE` | `/api/products/:id` | Admin | Safe delete (blocked if referenced in sales/purchases) |
| `GET` | `/api/inventory` | Admin, Staff | Inventory stock levels & low/out-of-stock summary |
| `GET` | `/api/inventory/transactions` | Admin | Stock movement audit ledger |
| `POST` | `/api/inventory/adjust` | Admin | Manual stock adjustment (`ADD`, `SUBTRACT`, `SET`) |

### Suppliers, Purchases, Billing/Sales & Expenses
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET/POST/PUT/DELETE` | `/api/suppliers` | Admin | Supplier CRUD & purchase history (`GET /:id`) |
| `GET/POST` | `/api/purchases` | Admin | Purchase history & recording (auto stock increase + idempotency) |
| `GET` | `/api/sales/config` | Admin, Staff | Shop header & tax configuration (`CASH` only) |
| `GET` | `/api/sales` | Admin, Staff | All sales (Admin) or own sales (Staff) |
| `GET` | `/api/sales/:id` | Admin, Staff | Invoice details & shop header |
| `POST` | `/api/sales` | Admin, Staff | Create Cash-Only sale & deduct stock atomically |
| `POST` | `/api/sales/:id/cancel` | Admin | Cancel sale & restore stock |
| `GET/POST/PUT/DELETE` | `/api/expenses` | Admin | Operating expense CRUD, filters & category breakdown |
| `GET` | `/api/dashboard/admin` | Admin | Live Admin KPIs, charts, alerts & recent sales |
| `GET` | `/api/dashboard/staff` | Admin, Staff | Live Staff KPIs & recent bills |
| `GET` | `/api/reports/overview` | Admin | Daily/Weekly/Monthly Sales, Profit, Top Products, Stock & CSV data |

---

## Testing Instructions

### Automated End-to-End Test Suite
Runs all API, authentication, role permission, purchase/sale stock, Cash-Only, cancellation, and profit calculations against an isolated temporary MongoDB database (`smart_inventory_e2e_test`, dropped cleanly after tests):
```bash
cd backend
npm test
```

### Frontend Production Build Check
```bash
cd frontend
npm run build
```

---

## Deployment Guide

### 1. Deploy Backend (Render / Railway)
1. Push your repository to GitHub.
2. Create a new **Web Service** pointing to the `backend/` root directory.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add Environment Variables:
   - `PORT=5000` (or platform-assigned)
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong 32+ char secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://your-frontend-domain.vercel.app`

### 2. Deploy Frontend (Vercel / Netlify)
1. Create a new project pointing to the `frontend/` root directory.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Add Environment Variable:
   - `VITE_API_BASE_URL=https://your-backend-domain.onrender.com/api`
5. Ensure `CLIENT_URL` on the backend matches your deployed frontend URL (without a trailing slash).
