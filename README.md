# Meridianfi

A crypto tracker and calculator toolkit. Log your buys and sells, watch live markets, and run the numbers that matter before you trade: position size, break-even, liquidation price, staking yield, tax-lot gains.

Most calculators are free. A one-time Pro unlock adds the advanced ones (a tax-lot optimizer, liquidity pool simulator, scenario and risk planner, portfolio rebalancer, long-term wealth planner, exchange cost comparison and a 2,000-path DCA risk simulator), each with charts, tables and plain-language takeaways. The Pro formulas run on the server and never ship to the browser.

## What's inside

- **Tracker**: record entries, see cost basis and P&L. Stored locally, synced to your account when signed in.
- **Markets**: live prices and charts.
- **Tools**: free calculators plus Pro calculators, defined in [src/tools/definitions.ts](src/tools/definitions.ts).
- **Accounts and Pro**: Supabase auth, Paystack payment, server-side verification in [api/paystack/verify.ts](api/paystack/verify.ts).
- **UI demo** (off by default): the old simulated exchange screens (Trade, Exchange, Withdraw, Dashboard). Run `npm run dev:demo` to see them.

## Stack

React 18, TypeScript, Vite, Material UI, Recharts, Framer Motion. Supabase for auth and storage. Vercel serverless functions in `api/`. Tests with Vitest.

## Getting started

Requires Node 18+.

```bash
npm install
cp .env.example .env   # fill in Supabase and Paystack keys
npm run dev
```

Without Supabase keys the app still runs as a local-only tracker. Create the database tables with [supabase/schema.sql](supabase/schema.sql).

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run dev:demo` | Dev server with the simulated exchange screens |
| `npm run build` | Typecheck and build |
| `npm test` | Run Vitest |
| `npm run lint` | Run ESLint |

## Layout

```text
api/        Vercel functions: account deletion, Paystack verify, paid tool compute
server/     Server-only code: Pro formulas, Paystack and Supabase helpers
supabase/   Database schema
src/
  tools/    Calculator definitions and free formulas
  pages/    Tracker, Markets, Tools, Home, Auth, Landing, Info
  utils/    Calculators, tracker storage and sync, Pro status
```
