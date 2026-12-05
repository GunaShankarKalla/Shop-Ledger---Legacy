# ShopLedger Legacy

ShopLedger is a small point-of-sale and back-office app for a retail and wholesale shop. It brings billing, stock tracking, customer credit (Khata), and GST reporting into one browser-based workspace.

## Features

- Create and review orders from a product catalogue with live pricing and coupon previews.
- Track stock, reserved quantities, and low-stock indicators.
- Apply GST rates by HSN code and produce printable HTML invoices with CGST and SGST breakdowns.
- Bill registered customers to Khata, enforce credit limits, and record settlements.
- View sales summaries, recent audit activity, and GST reconciliation reports.

## Requirements

- Node.js with npm

## Run locally

```sh
npm install
npm start
```

Then open [http://localhost:3000](http://localhost:3000). The server uses the `PORT` environment variable when set, and defaults to port `3000`.

## Data and configuration

- Shop settings, tax slabs, coupons, and the admin export key are in `config.js`.
- Products, customers, orders, settlements, and audit entries are stored in `data/db.json`. The app writes changes directly to this file.
- Back up `data/db.json` before running workflows that create orders, change stock, or record customer payments.

**Security:** `config.js` currently contains a hard-coded admin key, and `data/db.json` contains customer and transaction records. Replace the key and use non-sensitive sample data before sharing this code or deploying it. Do not expose the admin export key in a URL, logs, or screenshots.

## API overview

All JSON API routes are mounted under `/api`.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/products` | List products, optionally filtered by category or search text. |
| `GET` | `/api/coupons` | List active coupons. |
| `POST` | `/api/pricing/preview` | Preview order totals and coupon validity. |
| `GET` | `/api/orders` | List orders with optional status, search, and date filters. |
| `GET` | `/api/orders/:id` | Fetch one order. |
| `POST` | `/api/orders` | Create an order and update stock and, for Khata billing, customer balances. |
| `POST` | `/api/orders/:id/cancel` | Cancel an order. |
| `GET` | `/api/customers` | List customers and recent settlements. |
| `POST` | `/api/customers/:id/settle` | Record a customer payment. |
| `GET` | `/api/reports/dashboard` | Load shop summary and recent audit activity. |
| `GET` | `/api/reports/gst-reconciliation` | Review GST reconciliation data. |
| `GET` | `/api/admin/export?key=…` | Export the JSON store; requires the configured admin key. |

Printable invoices are served at `/orders/:id/invoice`.

## Project layout

```text
config.js         Shop, tax, coupon, and application settings
data/db.json      JSON-backed application data
docs/             Architecture documentation
lib/              Pricing, tax, inventory, orders, ledger, and reports logic
public/           Browser UI, styles, and client-side JavaScript
routes/           Express API routes
test/             Unit tests using Node's built-in test runner
server.js         Express app entry point
```

The `npm test` script is currently a placeholder. The test files use Node's built-in runner and can be run directly with `node --test` on a supported Node.js version.
