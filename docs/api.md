# API reference

Base URL: `http://localhost:4000/api`. JSON in, JSON out. Money is **cents** (integer), days are `YYYY-MM-DD`, months `YYYY-MM`.

Every route except `/health`, `/auth/register` and `/auth/login` needs:

```
Authorization: Bearer <token>
```

## Errors

Every error has the same shape:

```json
{ "error": "Validation failed", "details": ["amountCents must be a whole number of cents greater than 0"], "requestId": "1b2c3d4e" }
```

| Status | When |
|---|---|
| 400 | Bad input (validation, bad id, bad JSON) |
| 401 | No token, bad token, expired token, wrong password at login |
| 404 | Not found, **or it belongs to another user** |
| 409 | Duplicate (email, category name, budget for the same category) or a conflict (delete a used category) |
| 413 | Body too large |
| 429 | Too many login/register attempts |
| 500 | Bug on the server (see the server log with the `requestId`) |

## Auth

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` (8+ chars) | `201 { user, token }` + default categories |
| POST | `/auth/login` | `{ email, password }` | `200 { user, token }` |
| GET | `/auth/me` | | `200 { user }` |
| PATCH | `/auth/me` | `{ name?, currency? }` | `200 { user }` |
| POST | `/auth/change-password` | `{ currentPassword, newPassword }` | `200 { user, token }` (old tokens stop working) |

## Categories

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/categories` | `?includeArchived=true` | `200 { items }` |
| POST | `/categories` | `{ name, kind, color?, icon? }` | `201 category` |
| PATCH | `/categories/:id` | `{ name?, color?, icon?, archived? }` | `200 category` |
| DELETE | `/categories/:id` | | `204` (409 if used) |

## Transactions

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/transactions` | `?month&from&to&type&category&tag&q&minCents&maxCents&sort&page&limit` | `200 { items, page, limit, total, totalPages, totals }` |
| GET | `/transactions/:id` | | `200 transaction` |
| POST | `/transactions` | `{ type, title, amountCents, category, date, note?, tags? }` | `201 transaction` |
| PUT | `/transactions/:id` | same as POST (full replace) | `200 transaction` |
| DELETE | `/transactions/:id` | | `204` |
| POST | `/transactions/bulk-delete` | `{ ids: [...] }` | `200 { deleted }` |
| GET | `/transactions/tags` | | `200 { items: [{ tag, count }] }` |
| GET | `/transactions/suggestions` | `?q=co` (2+ chars) | `200 { items: [{ title, type, category, amountCents, uses }] }` |
| GET | `/transactions/export.csv` | same filters as the list | `200 text/csv` |
| POST | `/transactions/import` | `{ csv, dryRun? }` | `201 { imported, valid, skipped, errors, newCategories }` |

`sort`: `-date` (default), `date`, `-amount`, `amount`, `title`. `limit` max 100.

Example:

```bash
curl -s "http://localhost:4000/api/transactions?month=2026-11&type=expense&sort=-amount&limit=3" -H "Authorization: Bearer $TOKEN"
```

## Budgets

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/budgets` | `?month` | `200 { month, items, totals, progress }` — each item has `spentCents, remainingCents, percentUsed, status, forecastCents, forecastOver` |
| GET | `/budgets/suggestions` | `?month` | `200 { items: [{ category, averageCents, suggestedCents }] }` |
| POST | `/budgets` | `{ category, limitCents, alertPercent? }` | `201 budget` |
| PATCH | `/budgets/:id` | `{ limitCents?, alertPercent? }` | `200 budget` |
| DELETE | `/budgets/:id` | | `204` |

`status`: `ok` (below the alert), `warning` (alert ≤ spent ≤ limit), `over` (above the limit).

## Recurring

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/recurring` | | `200 { items, totals: { monthlyExpenseCents, monthlyIncomeCents } }` |
| GET | `/recurring/upcoming` | `?days=30` | `200 { items: [{ rule, title, amountCents, date }] }` |
| POST | `/recurring` | `{ title, type, amountCents, category, frequency, interval?, startDate, endDate? }` | `201 rule` (creates past-due transactions) |
| PATCH | `/recurring/:id` | `{ title?, type?, amountCents?, category?, endDate? }` | `200 rule` |
| PATCH | `/recurring/:id/active` | `{ active }` | `200 rule` |
| DELETE | `/recurring/:id` | | `204` (created transactions stay) |
| POST | `/recurring/run` | | `200 { rules, created }` |

## Goals

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/goals` | `?includeArchived=true` | `200 { items }` — each has `savedCents, percent, monthlyNeededCents, onTrack…` |
| GET | `/goals/:id` | | `200 goal` |
| POST | `/goals` | `{ name, targetCents, deadline?, icon? }` | `201 goal` |
| PATCH | `/goals/:id` | `{ name?, targetCents?, deadline?, icon?, archived? }` | `200 goal` |
| DELETE | `/goals/:id` | | `204` |
| POST | `/goals/:id/contributions` | `{ amountCents, kind: deposit \| withdraw, date?, note? }` | `201 goal` |
| DELETE | `/goals/:id/contributions/:contributionId` | | `200 goal` |

## Groups (split bills)

Every write returns the **full group detail**: `{ group, expenses, balances, settleUp, totals }`.

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/groups` | | `200 { items }` with `spentCents`, `expenseCount` |
| GET | `/groups/:id` | | `200 detail` |
| POST | `/groups` | `{ name, members: [{ name }], icon?, currency? }` | `201 detail` ("You" is added first) |
| PATCH | `/groups/:id` | `{ name?, icon?, currency? }` | `200 detail` |
| DELETE | `/groups/:id` | | `204` |
| POST | `/groups/:id/members` | `{ name }` | `201 detail` |
| DELETE | `/groups/:id/members/:memberId` | | `200 detail` (409 if they have expenses) |
| POST | `/groups/:id/expenses` | `{ title, amountCents, paidBy, splitType, participants?, shares?, date? }` | `201 detail` |
| DELETE | `/groups/:id/expenses/:expenseId` | | `200 detail` |
| POST | `/groups/:id/settle` | `{ from, to, amountCents, date? }` | `201 detail` |

`splitType`: `equal` (uses `participants`, empty = everybody), `exact` (`shares: [{ member, amountCents }]`, must add up),
`percent` (`shares: [{ member, percent }]`, must add up to 100). A positive balance means "others owe this person".

## Insights

| Method | Path | Query | Success |
|---|---|---|---|
| GET | `/insights/dashboard` | `?month` | `200 { overview, trend, breakdown, budgets, upcoming, goals, biggest, insights }` |
| GET | `/insights/trend` | `?month&months=6` | `200 { items: [{ month, incomeCents, expenseCents, netCents }] }` |
| GET | `/insights/categories` | `?month` | `200 { items: [{ category, totalCents, share, averageCents, changePercent }] }` |
| GET | `/insights/daily` | `?month` | `200 { items: [{ day, totalCents, count }] }` |
