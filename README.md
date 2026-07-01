# SplitWise Pro — Smart Debt Settlement Optimizer

A group expense tracker that computes the **minimum number of transactions**
needed to settle every debt in a group, using a greedy cash-flow
minimization algorithm.

## Why this exists

A naive expense log ("Bob owes Alice ₹200 for dinner", "Bob owes Carol ₹100
for the taxi"...) can leave a 5-person group needing 8–10 separate
repayments to settle up, when mathematically 3–4 would do. This project
nets everyone's balance and runs a greedy matcher to collapse that down.

## Architecture

```
┌──────────────────────────┐        ┌───────────────────────────┐
│        Browser            │        │      Next.js Server        │
│                            │        │                             │
│  React pages (App Router) │──────▶│  API routes (/app/api/**)  │
│  - /login /register       │  fetch │   - auth (JWT, httpOnly)   │
│  - /dashboard              │◀──────│   - groups / expenses      │
│  - /groups/[id]            │  JSON  │   - balances / settle      │
│    (Expenses / Balances /  │        │   - settlements            │
│     Settle Up tabs)        │        │                             │
└──────────────────────────┘        │  lib/settleDebts.ts  ◀── pure, │
                                      │  isolated algorithm, no I/O   │
                                      │                             │
                                      │  lib/db.ts                  │
                                      │   (JSON file store now,      │
                                      │    swap for MongoDB later)   │
                                      └───────────────────────────┘
```

- **Frontend:** Next.js 14 App Router + TypeScript + Tailwind. Server
  components handle auth/redirects and initial data; client components
  (`GroupClient`, `AddExpenseForm`, `SettleUpView`) handle interactivity.
- **Backend:** Next.js API routes — see the endpoint table below.
- **Auth:** JWT signed with `jsonwebtoken`, stored in an httpOnly cookie.
  Passwords hashed with `bcryptjs`.
- **Database:** a small file-backed JSON store (`lib/db.ts`,
  `data/db.json`) that mirrors the exact Mongo collection shapes from the
  original spec (Users / Groups / Expenses / Settlements). This runs
  anywhere with zero external infra, which is what makes the app runnable
  in this sandbox and on your own machine immediately. **It is not meant
  for a real multi-user production deploy** — see "Going to real MongoDB"
  below.

## The algorithm (the part that matters)

`lib/settleDebts.ts` is a **pure function** — no database, no HTTP, just
data in and data out. It's tested in isolation in
`lib/settleDebts.test.mjs` against 5 hand-calculated scenarios (run `node
lib/settleDebts.test.mjs`).

1. For every member, compute `net_balance = total_paid − total_owed`.
2. Split into creditors (positive) and debtors (negative).
3. Greedily match the biggest creditor against the biggest debtor, settle
   the smaller of the two amounts as one transaction, zero out whichever
   side hits zero, repeat.

This is a well-known heuristic. It is **not guaranteed to hit the
absolute mathematical minimum** — that variant is NP-hard in general
(it's related to partitioning balances into zero-sum subsets) — but it
gets very close in practice and runs in **O(n²)** with the simple
array-scan implementation here (**O(n log n)** if you swap the linear
scan for a max-heap, noted as a follow-up in the file). That
speed-vs-optimality tradeoff is exactly the kind of thing to walk through
on a whiteboard.

All money is stored as **integers in minor units** (paise/cents) — never
floats — specifically to avoid rounding-drift bugs in the split math.
Equal splits distribute any leftover remainder one unit at a time;
percentage splits use the "largest remainder" method so amounts always
sum exactly back to the total.

## API endpoints

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create user, set auth cookie |
| POST | `/api/auth/login` | Log in, set auth cookie |
| POST | `/api/auth/logout` | Clear auth cookie |
| GET | `/api/auth/me` | Current session user |
| GET / POST | `/api/groups` | List / create groups |
| GET | `/api/groups/:id` | Group detail + members |
| POST | `/api/groups/:id/members` | Add member by email |
| GET / POST | `/api/groups/:id/expenses` | List / add expenses |
| GET | `/api/groups/:id/balances` | Net balance per member |
| GET | `/api/groups/:id/settle` | Run the algorithm, return transactions |
| GET / POST | `/api/groups/:id/settlements` | List / record a paid transaction |

## Running locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

The JSON "database" is created automatically at `data/db.json` on first
write. Delete that file to reset all data.

By default JWTs are signed with a hardcoded dev secret. For anything
beyond local testing, copy `.env.example` to `.env` and set a real
`JWT_SECRET`.

## Going to real MongoDB / production deployment

`lib/db.ts` exposes a small set of functions (`createUser`,
`findUserByEmail`, `createGroup`, `findGroupsForUser`, `createExpense`,
`findExpensesForGroup`, `createSettlement`, `findSettlementsForGroup`,
etc.). To move to MongoDB Atlas:

1. Add `mongoose`, connect using a `MONGODB_URI` env var.
2. Define `User`, `Group`, `Expense`, `Settlement` schemas matching the
   TypeScript interfaces already in `lib/db.ts`.
3. Re-implement each exported function against the real collections.
4. Nothing in the API routes, algorithm, or frontend needs to change —
   they only ever call the functions in `lib/db.ts`.

Then deploy the Next.js app to Vercel as normal, with `MONGODB_URI` and
`JWT_SECRET` set as environment variables.

## What to say about this project in an interview

- **"Walk me through the algorithm."** Greedy creditor/debtor matching by
  largest magnitude first; explain why it's not provably optimal (NP-hard
  in general) and the speed/optimality tradeoff.
- **"What was the hardest part?"** Rounding-safe money math (integer
  minor units + remainder distribution for equal and percentage splits),
  and keeping the algorithm as a pure, independently testable function
  separate from the DB/API layer.
- **"How would you scale this?"** Move `settleDebts` to a max-heap for
  O(n log n), cache balance calculations instead of recomputing per
  request, index Mongo queries by `groupId`, move settlement computation
  to a background job for very large groups.

## Known simplifications (be upfront about these on your resume)

- Adding a member requires them to already have an account (no invite
  links).
- The local JSON store is single-process and not safe for concurrent
  production traffic — see the MongoDB migration notes above.
- No email verification or password reset flow.
