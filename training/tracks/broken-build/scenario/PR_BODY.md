## Checkout refactor

Order totals now use the shared `Money` type so checkout can carry a currency.

- `Order.totalCents` is replaced by `Order.total` (`{ amountCents, currency }`).
- Checkout builds the total with `money()`.
- Order tests updated.

Tests pass locally.
