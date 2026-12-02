import { getPhone } from "../catalog/phones";
import { getPlan, isCompatible } from "../plans/plans";
import { NotFoundError, ValidationError } from "../shared/errors";

export interface EsimActivation {
  id: string;
  customerId: string;
  sku: string;
  planId: string;
  status: "pending";
  activationCode: string;
}

const activations = new Map<string, EsimActivation>();
let nextId = 1;

export function resetEsim(): void {
  activations.clear();
  nextId = 1;
}

export function activateEsim(input: {
  customerId: string;
  sku: string;
  planId: string;
}): EsimActivation {
  if (!input.customerId) {
    throw new ValidationError("customerId is required");
  }
  const phone = getPhone(input.sku);
  const plan = getPlan(input.planId);
  if (!phone.esimCapable) {
    throw new ValidationError(`${phone.name} ${phone.storageGb}GB does not support eSIM`);
  }
  if (!isCompatible(phone, plan)) {
    throw new ValidationError(`${phone.name} does not support ${plan.name}`);
  }
  const id = `ESIM-${nextId++}`;
  const activation: EsimActivation = {
    id,
    customerId: input.customerId,
    sku: phone.sku,
    planId: plan.id,
    status: "pending",
    activationCode: `LPA:1$esim.goat.example$GOAT-${id}`,
  };
  activations.set(id, activation);
  return activation;
}

export function getActivation(id: string): EsimActivation {
  const activation = activations.get(id);
  if (!activation) {
    throw new NotFoundError(`Activation ${id} not found`);
  }
  return activation;
}
