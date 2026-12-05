# Repository Guidelines

## Project Structure & Module Organization

This repository is a small Node.js/Express point-of-sale application. `server.js` creates the app and mounts the API routers in `routes/`. Business logic lives in `lib/` (pricing, tax, inventory, orders, ledger, reports, and invoice rendering); shared settings are in `config.js`. Browser assets are in `public/`, and the current JSON-backed records are in `data/db.json`. `docs/` contains project documentation. There is no test directory in the current tree.

## Build, Test, and Development Commands

Install dependencies with `npm install` when setting up a development environment.

- `npm start` runs `node server.js` and serves the app at the configured port (3000 by default).
- `npm test` currently exits with “no test specified”; it does not run a test suite.

The app writes to `data/db.json`. Back up local data before trying workflows that create or modify orders, inventory, or customer balances.

## Coding Style & Naming Conventions

Match the existing CommonJS and ES5 style: `require()` imports, `module.exports` or `exports.*`, `var` declarations, semicolons, and two-space indentation. Use lowercase filenames such as `pricing.js` and `orders.js`; name exported functions for their actions, such as `computeTotals` or `reserve`. Keep HTTP request/response handling in `routes/` and put reusable business rules in `lib/`. No formatter or linter is configured, so follow nearby code and keep changes focused.

## Testing Guidelines

No test framework, test files, or coverage requirement is configured. For behavior changes, manually verify the affected route and related workflows, including checkout totals, stock changes, and Khata balances where relevant. Add automated tests when introducing a test framework, and document the command contributors should use.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so no repository-specific commit convention could be confirmed. Use a concise imperative subject, for example `Fix invoice GST calculation`. Pull requests should explain the user-visible change, list affected routes or modules, describe verification performed, and include screenshots for browser UI changes. Call out any effect on existing `data/db.json` records.

## Security & Configuration

Keep environment-specific settings out of commits. `config.js` currently contains shop details and an admin key; do not copy production secrets into examples or logs. Treat `data/db.json` as sensitive customer and transaction data, and avoid committing real customer records.
