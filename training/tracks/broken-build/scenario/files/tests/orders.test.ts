import { beforeEach, describe, expect, it } from "vitest";
import { resetInventory } from "../src/inventory/inventory";
import { checkout, getOrder, resetOrders } from "../src/orders/orders";

describe("checkout", () => {
  beforeEach(() => {
    resetInventory();
    resetOrders();
  });

  it("totals the order with sales tax", () => {
    const order = checkout({
      customerId: "c-1",
      planId: "goat-plus",
      items: [{ sku: "GOAT-X1-128", quantity: 2 }],
    });

    expect(order.subtotalCents).toBe(159800);
    expect(order.taxCents).toBe(12784);
    expect(order.total).toEqual({ amountCents: 172584, currency: "USD" });
    expect(getOrder(order.id)).toEqual(order);
  });

  it("rejects a 5G plan for a phone without 5G", () => {
    expect(() =>
      checkout({
        customerId: "c-1",
        planId: "goat-unlimited",
        items: [{ sku: "GOAT-LITE-64", quantity: 1 }],
      }),
    ).toThrow(/does not support/);
  });

  it("rejects an empty cart", () => {
    expect(() => checkout({ customerId: "c-1", planId: "goat-basic", items: [] })).toThrow(
      /Cart is empty/,
    );
  });
});
