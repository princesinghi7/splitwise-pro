# SplitWise Pro

Split group expenses fairly and settle up with the **fewest possible payments**.

- **Backend** – Express + TypeScript + MongoDB (Mongoose), JWT in an httpOnly cookie, zod validation.
- **Frontend** – Next.js 14 (App Router) + Tailwind. The browser only talks to Next; `/api/*` is proxied to the backend, so the auth cookie is first-party and no CORS setup is needed.

```
splitwise-pro/
├── backend/                 Express API
│   ├── src/
│   │   ├── domain/          pure logic: splitCalculator, settleDebts (heap), balances
│   │   ├── services/        auth, groups, expenses, settlements, ledger
│   │   ├── repositories/    Mongo + in-memory implementations (same interface)
│   │   ├── routes/ middleware/ validation/ config/ db/
│   │   ├── app.ts           createApp({ repos, config })  ← fully injectable
│   │   └── server.ts        bootstrap + graceful shutdown
│   ├── tests/               unit + API integration tests (vitest, supertest)
│   └── scripts/normalize-emails.ts   one-off v1 data migration
├── frontend/                Next.js UI
│   ├── app/                 pages (landing, login, register, dashboard, groups/[id])
│   ├── components/          forms, group view, settle-up view
│   ├── lib/                 api client, auth context, money helpers (+ tests)
│   └── middleware.ts        redirects signed-out visitors away from private pages
├── docker-compose.yml       local MongoDB
└── .github/workflows/ci.yml typecheck + test + build for both apps
```

## Quick start (about 2 minutes)

Requires Node 18.18+ (Node 20 recommended).

```bash
npm run install:all        # installs root, backend and frontend dependencies
npm run dev                # API on :5000, web on :3000
```

Open http://localhost:3000. `backend/.env` ships pre-filled for development with
`USE_IN_MEMORY_DB=true`, so it runs **without any database** (data resets when the API restarts).

### Use a real database

1. Put your connection string in `backend/.env`:
   ```
   USE_IN_MEMORY_DB=false
   MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/splitwise-pro
   ```
   (or `docker compose up -d mongo` and use `mongodb://127.0.0.1:27017/splitwise-pro`)
2. Make sure `JWT_SECRET` is a long random string: `openssl rand -base64 48`.
3. Restart `npm run dev`.

## Environment variables

| File | Variable | Purpose |
|---|---|---|
| `backend/.env` | `MONGODB_URI` | Mongo connection string (required unless `USE_IN_MEMORY_DB=true`) |
| | `JWT_SECRET` | **Required**, ≥ 32 chars. The server refuses to start without it |
| | `FRONTEND_URL` | Allowed CORS origin (default `http://localhost:3000`) |
| | `PORT`, `JWT_EXPIRES_IN_DAYS`, `BCRYPT_ROUNDS` | Optional tuning |
| | `USE_IN_MEMORY_DB` | Dev-only; refused when `NODE_ENV=production` |
| `frontend/.env.local` | `BACKEND_URL` | Where `/api/*` is proxied. **Needed at build time** (`next build`) |

## Scripts

| Command (from repo root) | What it does |
|---|---|
| `npm run dev` | API + web with hot reload |
| `npm test` | All backend and frontend tests |
| `npm run typecheck` | TypeScript checks for both apps |
| `npm run build` | Production builds |
| `npm run migrate:emails --prefix backend` | Dry-run the v1 e-mail normalisation (add `-- --apply` to write) |

## API

All routes are under `/api`. Errors are `{ "error": "message" }`. Amounts are **integers in paise**.

| Method & path | Description |
|---|---|
| `GET /health` | Liveness check |
| `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | Session (httpOnly cookie `splitwise_token`) |
| `GET /groups` · `POST /groups` | My groups with my net balance · create group |
| `GET /groups/:id` · `POST /groups/:id/members` | Group + members · add an existing user by exact email |
| `GET/POST /groups/:id/expenses` · `DELETE /groups/:id/expenses/:expenseId` | Expenses (`equal` / `custom` / `percentage`); delete by creator or payer |
| `GET /groups/:id/balances` | Net balance per member |
| `GET /groups/:id/settle` | Suggested payments that settle everyone |
| `GET/POST /groups/:id/settlements` · `DELETE …/:settlementId` | Record / undo a real payment (only payer or receiver) |

## What changed from v1 (and why)

**Bugs fixed**
- **Email lookup** built a RegExp from user input: `john+x@gmail.com` could not log in, and `.*@gmail.com` matched real users in "Add member". Now: lower-cased exact match with a unique index.
- **Percentage splits** accepted a ±0.01 tolerance, which could leave an expense not summing to its total and make `/settle` return 500 forever. Now: integer basis-points, exact 100 %, exact remainders.
- **Custom/percentage inputs** accepted negative and fractional values; duplicates were allowed. All validated now.
- **Settlements** accepted `"abc"`/`12.5` and let any member record a payment between two other people. Now validated, and only the payer or receiver may record or undo one.
- **JWT fallback secret** removed (startup fails without `JWT_SECRET`); cookie is `Secure` in production.
- Tests ran against a *copy* of the algorithm; they now import the real code and include regression tests for every bug above.
- Google Fonts `@import` sat after Tailwind rules (browsers ignore that); moved to the top.

**Improvements**
- Frontend/backend split, injectable architecture, repository layer (Mongo + in-memory).
- `settleDebts`: exact-pair matching + max-heaps → real O(n log n), ≤ n−1 payments (v1 only claimed it).
- Dashboard uses batched queries instead of N+1.
- Login rate-limit, helmet, global rate limit, body-size limit, constant-time-ish login, uniform 404 for non-members.
- New: delete expense, undo payment, payment history, per-expense split details, live "remaining to allocate" in the form, strict money parsing (no `parseFloat × 100`), error/retry states everywhere.

**Your data keeps working.** Collection names and fields are unchanged (`users`, `groups`, `expenses`, `settlements`). Old users with mixed-case emails need one run of `npm run migrate:emails --prefix backend -- --apply` so login (which now lower-cases) can find them.

## Deployment notes

- **Frontend** (e.g. Vercel): root directory `frontend`, env `BACKEND_URL=https://your-api.example.com` (set for the *build*).
- **Backend** (Render/Railway/Fly/VPS): root directory `backend`, build `npm ci && npm run build`, start `npm start`, env: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL=https://your-web.example.com`.
- Keep browser traffic going through the frontend's `/api` proxy. Calling the API cross-site directly would make the `SameSite=Lax` cookie third-party and it would not be sent.
- In Atlas, restrict network access to your backend's IP instead of `0.0.0.0/0` where possible.

## Tests

`npm test` runs 47 tests: split maths (incl. 500 randomised cases), settlement (randomised property test: always zero-sum, ≤ n−1 payments), balances, 20 API integration tests (auth, permissions, validation, regressions) and the frontend money parser/formatter.
The API tests run against the in-memory repository; the Mongo repository is a thin mapping layer over the same interface — run the app once against your Atlas/local database to confirm the connection details.
