import { getPhone } from "../catalog/phones";
import { reserve } from "../inventory/inventory";
import { getPlan, isCompatible } from "../plans/plans";
import { NotFoundError, ValidationError } from "../shared/errors";
import { money, percentOf, type Money } from "../shared/money";

export const SALES_TAX_RATE = 0.08;

export interface CartItem {
  sku: string;
  quantity: number;
}

export interface CheckoutRequest {
  customerId: string;
  items: CartItem[];
  planId: string;
}

export interface OrderLine {
  sku: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
}

export interface Order {
  id: string;
  customerId: string;
  planId: string;
  lines: OrderLine[];
  subtotalCents: number;
  taxCents: number;
  total: Money;
  status: "placed";
  createdAt: string;
}

const orders = new Map<string, Order>();
let nextId = 1000;

export function resetOrders(): void {
  orders.clear();
  nextId = 1000;
}

export function checkout(request: CheckoutRequest): Order {
  if (!request.customerId) {
    throw new ValidationError("customerId is required");
  }
  if (!Array.isArray(request.items) || request.items.length === 0) {
    throw new ValidationError("Cart is empty");
  }
  const plan = getPlan(request.planId);

  const lines: OrderLine[] = request.items.map((item) => {
    const phone = getPhone(item.sku);
    if (!isCompatible(phone, plan)) {
      throw new ValidationError(`${phone.name} does not support ${plan.name}`);
    }
    return {
      sku: phone.sku,
      name: `${phone.name} ${phone.storageGb}GB`,
      quantity: item.quantity,
      unitPriceCents: phone.priceCents,
    };
  });

  for (const line of lines) {
    reserve(line.sku, line.quantity);
  }

  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0,
  );
  const taxCents = percentOf(subtotalCents, SALES_TAX_RATE);

  const order: Order = {
    id: `GOAT-${nextId++}`,
    customerId: request.customerId,
    planId: plan.id,
    lines,
    subtotalCents,
    taxCents,
    total: money(subtotalCents + taxCents),
    status: "placed",
    createdAt: new Date().toISOString(),
  };
  orders.set(order.id, order);
  return order;
}

export function getOrder(id: string): Order {
  const order = orders.get(id);
  if (!order) {
    throw new NotFoundError(`Order ${id} not found`);
  }
  return order;
}

export function listOrders(): Order[] {
  return [...orders.values()];
}
