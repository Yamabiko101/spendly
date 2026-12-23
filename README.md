# Spendly

**Know where your money goes.** A full-stack personal finance web app to track expenses and income, stay inside monthly budgets, automate recurring payments, plan savings goals, and split shared bills with friends.

### 🚀 Live App: [https://spendly-gray-mu.vercel.app](https://spendly-gray-mu.vercel.app)

No installation required — open the web app, create your own account, or click **Try the demo account** to explore six months of sample financial data right away.

| Demo Account | Value |
|---|---|
| **URL** | [spendly-gray-mu.vercel.app](https://spendly-gray-mu.vercel.app) |
| **Email** | `demo@spendly.dev` |
| **Password** | `demo1234` |

![Spendly Dashboard](docs/screenshots/dashboard.png)

---

## Features & Product Tour

### 📊 Dashboard & Smart Insights
See your month at a glance: total spent, earned, saved, daily average, 6-month income vs. spending trends, category breakdown, upcoming recurring payments, and proactive insights (such as pace warnings before you exceed a budget and your monthly savings rate).

### 💸 Transactions & CSV Import / Export
Search and filter every expense and income entry by type, category, tag, or date. Press **`N`** anywhere in the app to add a transaction fast—Spendly suggests past titles and prefills the amount and category. Import existing data or export your records as CSV at any time.

![Spendly Transactions](docs/screenshots/transactions.png)

### 🎯 Monthly Budgets with Pace Alerts
Set monthly limits per category with visual progress bars that show today's marker, warning states as you approach your cap, end-of-month spending projections, and smart budget suggestions calculated from your last three months of spending.

![Spendly Budgets](docs/screenshots/budgets.png)

### 🛟 Savings Goals
Track savings targets with optional deadlines and contribution history. Spendly calculates exactly how much you need to set aside each month to reach every goal on time.

![Spendly Savings Goals](docs/screenshots/goals.png)

### 🤝 Split Bills with Friends
Create shared groups for trips or roommates, log expenses split equally, by exact amounts, or by percentage, and let Spendly simplify balances into the fewest possible settlement payments.

![Spendly Split Bills](docs/screenshots/split-bills.png)

### 🔁 Recurring Payments & Custom Categories
Automate regular income and bills (salary, rent, subscriptions) on monthly or yearly schedules, and organize your finances with custom categories, icons, and tags.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, React Router 7, Vite 7 |
| **Backend** | Node.js 22+, Express 5, Mongoose 9, JWT, Helmet, bcryptjs |
| **Database** | MongoDB Atlas (production) · `mongodb-memory-server` (zero-setup local mode) |
| **Hosting** | Vercel Services (`client` + `server` deployed together on one domain) |

### Project Structure

```text
spendly/
├── client/             # React + Vite frontend
├── server/             # Express REST API, Mongoose models, auth, seed scripts
├── docs/screenshots/   # Product screenshots used in this README
├── scripts/            # Cross-platform local setup script
├── vercel.json         # Vercel Services config (Vite client + Express server)
└── render.yaml         # Optional Render Blueprint config
```

---

## Run Locally

You can also run Spendly on your own machine—only **[Node.js 22.12+](https://nodejs.org)** is required. By default, local mode starts an in-memory MongoDB automatically and seeds the demo account (`demo@spendly.dev` / `demo1234`), so you don't need to install a database to try it.

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Yamabiko101/spendly.git
   cd spendly
   ```

   *(Or click **Code → Download ZIP** on GitHub and unzip it.)*

2. **Start the app:**

   | System | Command |
   |---|---|
   | **macOS / Linux** | `./start.sh` |
   | **Windows** | Double-click `start.bat` |
   | **Any system** | `npm start` |

3. **Open in your browser:** **http://localhost:5173**

The first start installs dependencies (~1 minute) and creates local `.env` files automatically. Press `Ctrl + C` in the terminal to stop.

> **Note:** In the default in-memory mode, local demo data resets every time you restart the server. To persist data locally, set `MONGO_URI` in `server/.env` to a local MongoDB or MongoDB Atlas connection string, and run `npm run seed` once if you want the demo dataset loaded into it.

---

## Deploy Your Own Instance

Spendly is preconfigured for **Vercel** (`vercel.json` using Vercel Services + `server/src/vercel.js`) with **MongoDB Atlas**:

1. Create a free **M0** cluster on **[MongoDB Atlas](https://www.mongodb.com/atlas)**, create a database user, allow access from `0.0.0.0/0` in **Network Access**, and copy your `MONGO_URI`.
2. Import this repository in **[Vercel](https://vercel.com/new)** (keep **Root Directory** at `./`).
3. Add two **Environment Variables**:
   - `MONGO_URI` — your MongoDB Atlas connection string (ending in `/spendly?retryWrites=true&w=majority`)
   - `JWT_SECRET` — any long random string
4. Click **Deploy**. On the first request against an empty database, Spendly automatically creates the demo account (`demo@spendly.dev` / `demo1234`).

*(A `render.yaml` Blueprint is also included if you prefer deploying on Render.)*

---

## Local Troubleshooting

| What you see | How to fix it |
|---|---|
| `Node.js 22.12 or newer is needed` | Install the latest LTS release from [nodejs.org](https://nodejs.org). |
| `Port 5173 is in use` | Spendly is already running in another terminal window—close it first. |
| `Cannot reach the server` | Check that the terminal running Spendly is still open. |
| `./start.sh: Permission denied` | Run `chmod +x start.sh` once, then run `./start.sh` again. |
