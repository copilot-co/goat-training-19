import { formatCents } from "../money";
import type { PlacedOrder } from "../types";

interface OrderConfirmationProps {
  order: PlacedOrder | null;
  error: string | null;
}

export function OrderConfirmation({ order, error }: OrderConfirmationProps) {
  let message = "";
  if (error) {
    message = `Could not place order: ${error}`;
  } else if (order) {
    message = `Order ${order.id} placed. Total ${formatCents(order.total.amountCents)}.`;
  }

  return (
    <p className="order-result" role="status" aria-live="polite">
      {message}
    </p>
  );
}
