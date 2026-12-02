import { useEffect, useState } from "react";
import { fetchPhones, fetchPlans, placeOrder } from "../api";
import type { OrderRequest, Phone, PlacedOrder, Plan } from "../types";
import { CheckoutForm } from "./CheckoutForm";
import { EsimActivation } from "./EsimActivation";
import { Header } from "./Header";
import { OrderConfirmation } from "./OrderConfirmation";
import { PhoneList } from "./PhoneList";

export function App() {
  const [phones, setPhones] = useState<Phone[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([fetchPhones(), fetchPlans()])
      .then(([loadedPhones, loadedPlans]) => {
        setPhones(loadedPhones);
        setPlans(loadedPlans);
      })
      .catch((error: Error) => setLoadError(error.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleOrder(request: OrderRequest) {
    setSubmitting(true);
    setOrderError(null);
    try {
      setOrder(await placeOrder(request));
    } catch (error) {
      setOrder(null);
      setOrderError((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header />
      <main>
        {loading && <p>Loading the store...</p>}
        {loadError && <p role="alert">Could not load the store: {loadError}</p>}
        {!loading && !loadError && (
          <>
            <PhoneList phones={phones} />
            <section aria-labelledby="checkout-heading">
              <h2 id="checkout-heading">Checkout</h2>
              <CheckoutForm
                phones={phones}
                plans={plans}
                submitting={submitting}
                onSubmit={handleOrder}
              />
              <OrderConfirmation order={order} error={orderError} />
            </section>
            <EsimActivation phones={phones} plans={plans} />
          </>
        )}
      </main>
    </>
  );
}
