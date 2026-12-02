import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Phone, Plan } from "../types";
import { EsimActivation } from "./EsimActivation";

const phones: Phone[] = [
  { sku: "GOAT-X1-128", name: "GOAT X1", storageGb: 128, priceCents: 79900, supports5g: true, esimCapable: true, inStock: 5 },
  { sku: "GOAT-LITE-64", name: "GOAT Lite", storageGb: 64, priceCents: 34900, supports5g: false, esimCapable: false, inStock: 5 },
];
const plans: Plan[] = [{ id: "goat-basic", name: "GOAT Basic", monthlyCents: 2500, dataGb: 5, requires5g: false }];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("EsimActivation", () => {
  it("lists only eSIM capable phones", () => {
    render(<EsimActivation phones={phones} plans={plans} />);
    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options).toContain("GOAT X1 128GB");
    expect(options).not.toContain("GOAT Lite 64GB");
  });

  it("shows the activation code after activating", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ id: "ESIM-1", status: "pending", activationCode: "LPA:1$goat" }, 201));
    const user = userEvent.setup();
    render(<EsimActivation phones={phones} plans={plans} />);

    await user.click(screen.getByRole("button", { name: "Activate" }));

    expect(await screen.findByText("Activation ESIM-1 is pending. Code: LPA:1$goat")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/esim/activations");
    expect(JSON.parse(String(init?.body))).toEqual({ customerId: "web-customer", sku: "GOAT-X1-128", planId: "goat-basic" });
  });
});
