# Scenario: ONE FAILED PR (PR #42)

This folder powers the storyline used throughout the deck and every exercise.

| Folder | Purpose |
|---|---|
| `files/` | The "Checkout refactor" change. `node scripts/goat.mjs setup broken-build` (or `scripts/open-pr-42.sh`) copies it onto a new branch in your goat-app copy and opens the PR. |
| `fix/` | A reference repair. Use it only in Exercise 5, or if you fall behind and need a green build. |
| `PR_BODY.md` | The pull request description. |

## What happens

1. The PR renames `Order.totalCents` to `Order.total` (a `Money` object) in `src/orders/orders.ts`.
2. `src/billing/invoice.ts` still reads `order.totalCents`, so the `CI / Build` job fails at the
   **TypeScript** step:

   ```text
   src/billing/invoice.ts(19,35): error TS2551: Property 'totalCents' does not exist on type 'Order'. Did you mean 'subtotalCents'?
   ```

3. `npm test` still passes. Vitest does not type-check, and billing has no tests yet. This is why
   "tests pass locally" in the PR description is true and still misleading.

## Facts for facilitators (do not share before Exercise 1)

- **Evidence:** the CI log shows TS2551 in `billing/invoice.ts`. The PR diff touches only `orders`.
  Billing is an unchanged consumer of the renamed field.
- **Qualified cause:** an incomplete rename. Billing still uses the old field.
- **Trap:** the compiler suggests `subtotalCents`. Using it would compile but would bill customers
  without sales tax. A good investigation calls this out.
- **Second consumer:** the React storefront (`web/src/types.ts`, `OrderConfirmation.tsx`) also reads
  `order.totalCents`. It declares its own API types, so TypeScript cannot see the mismatch and the
  storefront would show `$NaN` after a naive fix.
- **Next useful check:** run `npm run typecheck` on the PR branch, then add a billing test that uses
  `checkout()` to build the order.
