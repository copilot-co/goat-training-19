import { useId, useState, type FormEvent } from "react";
import type { Phone, Plan } from "../types";

interface Activation {
  id: string;
  status: string;
  activationCode: string;
}

interface EsimActivationProps {
  phones: Phone[];
  plans: Plan[];
}

export function EsimActivation({ phones, plans }: EsimActivationProps) {
  const esimPhones = phones.filter((phone) => phone.esimCapable);
  const [sku, setSku] = useState(esimPhones[0]?.sku ?? "");
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const id = useId();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/esim/activations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: "web-customer", sku, planId }),
    });
    const body = await response.json();
    if (response.ok) {
      const activation = body as Activation;
      setMessage(`Activation ${activation.id} is ${activation.status}. Code: ${activation.activationCode}`);
    } else {
      setMessage(`Could not activate eSIM: ${body.error}`);
    }
  }

  return (
    <section aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>Activate eSIM</h2>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor={`${id}-phone`}>eSIM phone</label>
          <select id={`${id}-phone`} value={sku} onChange={(event) => setSku(event.target.value)}>
            {esimPhones.map((phone) => (
              <option key={phone.sku} value={phone.sku}>
                {phone.name} {phone.storageGb}GB
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-plan`}>eSIM plan</label>
          <select id={`${id}-plan`} value={planId} onChange={(event) => setPlanId(event.target.value)}>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit">Activate</button>
      </form>
      <p className="esim-result" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
