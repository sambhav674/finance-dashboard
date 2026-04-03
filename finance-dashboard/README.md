# Finance Dashboard

Full-stack demo for income/expense tracking with role-based access (viewer / analyst / admin), JWT auth, SQLite, and a dark editorial React UI.

## Setup

1. **Backend**
   ```bash
   cd backend
   npm install
   cp .env.example .env   # optional; repo includes `.env` for local dev
   npm run seed
   npm run dev
   ```
   API listens on **http://localhost:5000**.

   **Windows (`better-sqlite3`):** This package uses native bindings. If `npm install` fails (e.g. prebuild download timeout or missing compiler), install [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with the **Desktop development with C++** workload, then run `npm install` again. Alternatively, use **WSL** or another environment where prebuilds are available.

2. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   App runs on **http://localhost:5173** with Vite proxying `/auth`, `/records`, `/dashboard`, and `/users` to the backend.

## Demo credentials

| Email             | Password   | Role    |
|-------------------|------------|---------|
| admin@demo.com    | admin123   | admin   |
| analyst@demo.com  | analyst123 | analyst |
| viewer@demo.com   | viewer123  | viewer  |

## API endpoints

All authenticated routes expect header: `Authorization: Bearer <token>`.

Success shape: `{ message: string, data?: any }`.  
Error shape: `{ error: string, details?: string[] }`.

| Method | Path | Min. role | Description |
|--------|------|-----------|-------------|
| POST | `/auth/register` | — | Register (defaults to `viewer`); validates name, email, password; returns JWT + user (no password). |
| POST | `/auth/login` | — | Login; rejects inactive users; returns JWT + user. |
| GET | `/auth/me` | authenticated | Current user from token. |
| GET | `/records` | viewer | List records; query: `type`, `category`, `from`, `to`, `page`, `limit`; paginated + total. |
| GET | `/records/:id` | viewer | Single record (not soft-deleted). |
| POST | `/records` | analyst | Create record (`amount` > 0, `type`, `category`, `date`, optional `notes`). |
| PUT | `/records/:id` | analyst | Update record; analysts may only edit rows they created; admins may edit any. |
| DELETE | `/records/:id` | admin | Soft delete (`is_deleted = 1`). |
| GET | `/dashboard/summary` | viewer | `total_income`, `total_expenses`, `net_balance`, `total_records`, `category_totals[]`, `recent_activity[]` (last 10). |
| GET | `/dashboard/trends` | analyst | Monthly income/expenses/net for last `months` (default 6, max 24). |
| GET | `/dashboard/insights` | analyst | Averages and highest income/expense months over all data. |
| GET | `/users` | admin | List users (no passwords). |
| POST | `/users` | admin | Create user (`name`, `email`, `password`, `role`). |
| PATCH | `/users/:id/role` | admin | Set role; cannot change own role. |
| PATCH | `/users/:id/status` | admin | `active` / `inactive`; cannot deactivate self. |

## Assumptions

- **Soft delete**: Deleted records stay in the database with `is_deleted = 1` and are excluded from queries and aggregates.
- **Role hierarchy**: viewer (1) &lt; analyst (2) &lt; admin (3). `requireRole('analyst')` allows analyst and admin; `requireRole('admin')` allows admin only.
- **Analyst edits**: Analysts can only **edit** records where `created_by` matches their user id; admins have no such restriction.
- **Viewers**: No create/edit/delete on records and no user management; UI hides actions and APIs return 403 where applicable.
- **Money display**: Amounts are formatted as **Indian Rupees** (e.g. `₹ 85,000.00`) via `Intl` / `en-IN`.
- **Database table names**: The spec mentioned `sqlusers`; this project uses a standard **`users`** table (same columns), with `records.created_by` referencing `users(id)`.

## Tech choices

- **Express + better-sqlite3**: Simple deployment, file-based DB, synchronous SQL suitable for moderate traffic demos.
- **JWT + bcrypt**: Stateless auth and standard password hashing without storing plaintext.
- **Generic `validate(schema)`**: One middleware pattern for consistent 400 responses with `details[]`.
- **Vite + React 18 + React Router v6**: Fast dev UX and familiar SPA routing.
- **Recharts**: Composable charts for trends and category bars without heavy custom D3 work.
- **Axios + interceptors**: Centralized Bearer token and 401 → logout redirect.
