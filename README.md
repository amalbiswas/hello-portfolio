# MSME Automation Hub

Working demo apps for small manufacturers, wholesalers and local businesses, by Amal Biswas.

| Demo | Who it is for | What it does |
|---|---|---|
| Order Desk | Manufacturers and wholesalers | Shows where each order stands and checks its papers before dispatch |

The demos use made-up data that stays in your browser. Please don't enter real customer details.

## Run it on your computer

1. Run `npm install`.
2. Run `npm run dev`.
3. Open http://localhost:3000.

Run `npm test` to check the order rules. Optional settings are listed in `.env.example`.

## Add a demo

Create a folder in `src/demos/`, then add one entry to `src/demos/registry.ts`. A demo can use code from its own folder and `src/shared/` only.
