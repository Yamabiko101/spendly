# Architecture

## The big picture

```
Browser                          Server (Node + Express)                         MongoDB
───────                          ───────────────────────                         ───────
React page
  └ feature component
      └ api/endpoints.js
          └ api/client.js  ──HTTP JSON──▶  app.js middleware
             (adds token)                    requestLogger → helmet → cors → express.json
                                           routes/index.js  (/api/…)
                                             requireAuth  (token → req.user)
                                           routes/xxxRoutes.js
                                             validateId / validateBody / validateQuery
                                           controllers/xxxController.js
                                           services/xxxService.js   ──Mongoose──▶  collections
                                           (business rules)          ◀──────────
                                           res.status(…).json(…)
          ◀──────────────────────────────  or an error → errorHandler → { error, details, requestId }
```

**Rule of thumb for each layer**

| Layer | Knows about | Does NOT know about |
|---|---|---|
| route | URL, method, which middleware | business rules |
| middleware | one cross-cutting job (auth, validation, logging) | specific features |
| controller | `req` and `res` | MongoDB queries |
| service | the rules and the models | `req`, `res`, HTTP |
| model | the shape of a document, indexes | anything else |
| utils | pure math (dates, money, split) | the database |

## One request, step by step

Example: you add "Lunch, 12.50, Food" in the "New transaction" dialog.

| # | Where | What happens | Data at this point |
|---|---|---|---|
| 1 | `client/src/features/transactions/TransactionForm.jsx` `handleSubmit` | Validates the form, converts "12.50" to cents | `{ title: 'Lunch', amountCents: 1250, category: '64b…', date: '2026-11-10', … }` |
| 2 | `client/src/features/transactions/TransactionModal.jsx` `handleSubmit` | Chooses create or update | same |
| 3 | `client/src/api/endpoints.js` `transactionsApi.create` | `POST /transactions` | same |
| 4 | `client/src/api/client.js` `request` | Adds `Authorization: Bearer <token>`, `fetch()` | JSON text |
| 5 | `server/src/app.js` | `requestLogger` gives a request id; `express.json()` fills `req.body` | `req.body` object |
| 6 | `server/src/routes/index.js` | `requireAuth` checks the token, loads the user | `req.user` |
| 7 | `server/src/routes/transactionRoutes.js` | `validateBody(transactionSchema)` cleans the body (400 if bad) | `date` is now a `Date` |
| 8 | `server/src/controllers/transactionController.js` `create` | Calls the service with the user id | |
| 9 | `server/src/services/transactionService.js` `createTransaction` | Checks the category belongs to the user and fits the type, saves | Mongoose document |
| 10 | controller | `res.status(201).json(transaction)` | `{ id, title, category: { name, icon… } }` |
| 11 | `TransactionModal` → `AppLayout` | Toast "Lunch added", `bumpData()` | |
| 12 | Every page using `dataVersion` | `useApi` loads again | new list |

## Design decisions

- **Money is whole cents** (`1250` = 12.50) everywhere: database, API, client state.
  Only the UI converts (`utils/money.js`). Decimals in JS are not exact.
- **Dates are midnight UTC** and the API uses `YYYY-MM-DD`. Months are `YYYY-MM` strings.
  A month range is `[first day, first day of next month)`, so the last day is never lost.
- **Every query starts with the user id.** Services find documents with `{ _id, user }`,
  so another user's id returns 404 (not 403: we do not even say it exists).
- **Validation twice**: our schemas (`validators/schemas.js`) give clear 400 messages and
  remove unknown fields; Mongoose validation is the last safety net.
- **Express 5** sends errors thrown in `async` handlers to `errorHandler` automatically:
  no `try/catch` in controllers.
- **Recurring rules** store `nextRunDate` (the next payment not created yet). A job runs every hour
  and creates what is due. A unique index `(recurringRule, date)` makes running twice safe.
- **Split bills** keep the math in `utils/split.js` (pure functions, unit-tested): equal split with
  cent remainders, percent split with largest remainder, balances, and greedy debt simplification.
- **Insights** are computed on request from aggregations (`services/insightService.js`); nothing is cached.
- **Client data loading** uses one small hook, `useApi(load, deps)`, that ignores stale answers.
  After a change, pages reload by bumping `dataVersion` (from `AppLayout`).
- **Filters live in the URL** (`?month=2026-10&type=expense&page=2`) so reload and back work.
- **No UI or chart library**: a small UI kit in `components/ui` and SVG charts in `components/charts`.

## Data model

```
User ──< Category
  │  ──< Transaction >── Category
  │                  >── RecurringRule (optional, when created by a rule)
  │  ──< Budget >── Category            (one per category)
  │  ──< RecurringRule >── Category
  │  ──< Goal  (contributions[] embedded)
  └──< Group (members[] embedded) ──< GroupExpense (shares[] embedded)
```

| Collection | Important fields | Indexes |
|---|---|---|
| users | `email` (unique, lowercase), `passwordHash`, `currency`, `tokenVersion` | email |
| categories | `user`, `name`, `kind`, `color`, `icon`, `archived` | unique `(user, kind, name)` case-insensitive |
| transactions | `user`, `type`, `title`, `amountCents`, `category`, `date`, `tags[]`, `note`, `source`, `recurringRule` | `(user, date)`, `(user, category, date)`, unique `(recurringRule, date)` |
| budgets | `user`, `category`, `limitCents`, `alertPercent` | unique `(user, category)` |
| recurringrules | `frequency`, `interval`, `startDate`, `nextRunDate`, `endDate`, `active` | `(active, nextRunDate)` |
| goals | `targetCents`, `deadline`, `contributions[]` | `user` |
| groups | `owner`, `members[]` (`name`, `isOwner`), `currency` | `owner` |
| groupexpenses | `group`, `paidBy`, `splitType`, `shares[]`, `isSettlement` | `(group, date)` |

## Tests

- `server/tests/unit/*` test pure functions (dates, recurrence, split math, csv, validation).
- `server/tests/api/*` start an in-memory MongoDB once per file, empty it before each test,
  and call the real Express app with `supertest`. `signUp(app)` returns a client with a token.
- `client/test/*` render components with Testing Library. `mockFetch()` fakes the API.
