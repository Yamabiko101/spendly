# Spendly

A personal finance app to track your money: expenses, income, budgets, recurring payments,
savings goals and shared bills with friends.

**Live Demo:** https://spendly-gray-mu.vercel.app *(click **Try the demo account** or sign up)*

## What you can do

- **Track expenses and income** with categories, tags and notes. Search and filter everything.
- **Add things fast**: press `N` anywhere. Spendly suggests past entries and fills the amount and category.
- **Set budgets** per category and get a warning before you spend too much.
- **Automate recurring payments** like rent, salary or subscriptions.
- **Save for goals** and see how much to put aside each month.
- **Split bills** with friends or roommates and see who owes whom.
- **See your month at a glance**: trends, spending by category, a spending calendar and upcoming payments.
- **Import and export** your data as CSV.

## How to run it

1. Install **[Node.js](https://nodejs.org)** (version 22.12 or newer). Nothing else is needed.
2. Download the project:

   ```bash
   git clone https://github.com/Yamabiko101/spendly.git
   cd spendly
   ```

   Or click **Code → Download ZIP** on GitHub and unzip it.

3. Start it:

   | System | How |
   |---|---|
   | macOS / Linux | `./start.sh` |
   | Windows | Double-click `start.bat` |
   | Any system | `npm start` |

4. Open **http://localhost:5173** in your browser.

The first start takes about a minute (it installs what it needs). To stop the app, press `Ctrl + C` in the terminal.

## Try it with the demo account

On the login page, click **Try the demo account**, or log in with:

| Email | Password |
|---|---|
| `demo@spendly.dev` | `demo1234` |

It already has six months of example data. You can also create your own account.

> The demo data is reset every time you start the app.

## Deploy for free (Vercel + MongoDB Atlas)

This repo is configured (`vercel.json` using Vercel Services + `server/src/vercel.js`) to run both the React/Vite `client` and the Express `server` in a single free **Vercel** project:

1. Create a free cluster on **[MongoDB Atlas](https://www.mongodb.com/atlas)** (M0 tier), add a database user, allow access from `0.0.0.0/0` in **Network Access**, and copy your `MONGO_URI`.
2. Open **[Vercel](https://vercel.com)**, click **Add New → Project**, and import this GitHub repository (leave **Root Directory** at the project root).
3. In **Environment Variables**, add:
   - `MONGO_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — any long random string
4. Click **Deploy**. On the first request against an empty database, the demo account (`demo@spendly.dev` / `demo1234`) is created automatically.

*(Alternative: a `render.yaml` Blueprint is also included if you prefer deploying on Render.)*

## Problems?

| What you see | What to do |
|---|---|
| "Node.js ... or newer is needed" | Install the latest LTS version from https://nodejs.org |
| "Port 5173 is in use" | Spendly is already open in another terminal. Close it first. |
| "Cannot reach the server" | Make sure the terminal where you started Spendly is still running. |
| `./start.sh: Permission denied` | Run `chmod +x start.sh` once, then try again. |
