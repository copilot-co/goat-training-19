import type { Order } from "../orders/orders";
import { getPlan } from "../plans/plans";
import { formatCents } from "../shared/money";

export interface Invoice {
  orderId: string;
  customerId: string;
  deviceChargeCents: number;
  firstMonthPlanCents: number;
  amountDueCents: number;
  amountDueDisplay: string;
}

/**
 * The first invoice covers the device order total plus the first month of the plan.
 */
export function createInvoice(order: Order): Invoice {
  const plan = getPlan(order.planId);
  const deviceChargeCents = order.total.amountCents;
  const amountDueCents = deviceChargeCents + plan.monthlyCents;
  return {
    orderId: order.id,
    customerId: order.customerId,
    deviceChargeCents,
    firstMonthPlanCents: plan.monthlyCents,
    amountDueCents,
    amountDueDisplay: formatCents(amountDueCents),
  };
}
