import { beforeEach, describe, expect, it } from "vitest";
import { availableUnits, reserve, resetInventory, stockBySite } from "../src/inventory/inventory";

describe("inventory", () => {
  beforeEach(() => resetInventory());

  it("sums stock across warehouses", () => {
    expect(availableUnits("GOAT-FOLD-512")).toBe(8);
  });

  it("draws from the fullest warehouse first", () => {
    reserve("GOAT-FOLD-512", 6);
    expect(stockBySite("GOAT-FOLD-512")).toEqual({ denver: 0, austin: 0, seattle: 2 });
  });

  it("rejects a reservation larger than stock", () => {
    expect(() => reserve("GOAT-FOLD-512", 9)).toThrow(/Not enough stock/);
  });

  it("rejects a non-positive quantity", () => {
    expect(() => reserve("GOAT-X1-128", 0)).toThrow(/positive whole number/);
  });

  it("reports zero for an unknown SKU", () => {
    expect(availableUnits("NOPE")).toBe(0);
  });
});
