# Spendly

A personal finance app built with the **MERN** stack (MongoDB, Express, React, Node.js).

Track expenses and income, set monthly budgets, automate recurring payments, save for goals,
split bills with friends, and see where your money goes.

## Quick start

You only need **[Node.js 22.12 or newer](https://nodejs.org)**. You do **not** need to install MongoDB:
the server starts its own database in memory, with demo data.

```bash
git clone https://github.com/Yamabiko101/spendly.git
cd spendly
```

| System | Start the app | Run the tests |
|---|---|---|
| macOS / Linux | `./start.sh` | `./test.sh` |
| Windows | double-click `start.bat` | double-click `test.bat` |
| Any (with npm) | `npm start` | `npm run setup && npm test` |

Then open **http://localhost:5173** and click **Try the demo account**. Stop with `Ctrl + C`.

The start script creates the `.env` files, installs the dependencies the first time,
and runs the API (port 4000) and the web app (port 5173) together.
The first start downloads a MongoDB binary (about 80 MB) once.

### Demo accounts

| Email | Password |
|---|---|
| `demo@spendly.dev` | `demo1234` |
| `maria@spendly.dev` | `maria1234` |

The demo data (6 months of transactions, budgets, goals, groups) is created again on every start.
To keep your data, use a real database: see [Settings](#settings).

## Features

- **Accounts**: register, log in, change password, choose a currency.
- **Transactions**: expenses and income with categories, tags and notes; search, filters, sort, pages, bulk delete.
- **Quick add**: press `N` anywhere; the title suggests past entries and fills the amount and category.
- **CSV**: export any list; import with a "check file" step that shows errors line by line.
- **Budgets**: a monthly limit per category, warnings, a forecast and suggestions from your history.
- **Recurring**: rent, salary and subscriptions are added automatically (weekly, monthly, yearly).
- **Goals**: savings goals with a deadline and "save X per month".
- **Split bills**: groups with friends, split equally, by amount or by percent, and the fewest payments to settle up.
- **Dashboard**: 6-month trend, spending by category, a spending calendar, upcoming payments and insights.

## Settings

The start script copies `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`.
Change them if you need to:

| File | Variable | Default | Meaning |
|---|---|---|---|
| `server/.env` | `PORT` | `4000` | Port of the API |
| | `MONGO_URI` | empty | Empty = in-memory database. Or a real one, like `mongodb://127.0.0.1:27017/spendly` |
| | `JWT_SECRET` | `dev-only-secret-change-me` | Secret that signs logins. Use a long random value in production |
| | `CLIENT_ORIGIN` | `http://localhost:5173` | Address of the web app (CORS) |
| | `RECURRING_JOB_MINUTES` | `60` | How often recurring payments are created. `0` = never |
| `client/.env` | `VITE_API_URL` | `http://localhost:4000/api` | Address of the API |

With a real `MONGO_URI`, fill it once with demo data: `npm run seed`.

## Useful commands

| Command | What it does |
|---|---|
| `npm start` | Prepare and start everything |
| `npm run dev` | Start API + web app (after setup) |
| `npm test` | All tests (server, then client) |
| `npm run test:server` / `npm run test:client` | Only one side |
| `npm run test:file -w server -- tests/api/budgets.test.js` | One server test file |
| `npm run build -w client` | Production build of the web app (`client/dist`) |

## Project structure

```
spendly/
├── start.sh / start.bat     start everything
├── test.sh / test.bat       run every test
├── scripts/setup.mjs        checks Node, creates .env files, installs dependencies
├── docs/                    architecture.md, api.md
├── server/                  Node + Express + Mongoose
│   ├── src/
│   │   ├── app.js           middleware and routes
│   │   ├── server.js        entry point
│   │   ├── routes/          URLs
│   │   ├── controllers/     read the request, send the response
│   │   ├── services/        business rules
│   │   ├── models/          database schemas
│   │   ├── middleware/      auth, validation, errors, logging
│   │   └── utils/           dates, money, split math, CSV…
│   └── tests/               node:test + supertest
└── client/                  React + Vite
    ├── src/
    │   ├── pages/           one file per screen
    │   ├── features/        forms and cards of each feature
    │   ├── components/      shared UI and SVG charts
    │   ├── api/             calls to the API
    │   └── hooks/, context/, utils/, styles/
    └── test/                Vitest + Testing Library
```

More detail: [docs/architecture.md](docs/architecture.md) and [docs/api.md](docs/api.md).

## Troubleshooting

| Problem | Fix |
|---|---|
| `Node.js ... or newer is needed` | Install the current LTS from https://nodejs.org |
| `Port 5173 is in use` or `EADDRINUSE :4000` | Another copy is running. Close it, or change `PORT` / the Vite port |
| The page says "Cannot reach the server" | The API is not running: look at the `[server]` lines in the terminal |
| You were logged out | Normal after the server restarts with the in-memory database: log in again |
| `./start.sh: Permission denied` | Run `chmod +x start.sh test.sh` once |
