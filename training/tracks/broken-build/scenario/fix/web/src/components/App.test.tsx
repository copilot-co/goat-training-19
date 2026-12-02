import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";

const phones = [
  { sku: "GOAT-LITE-64", name: "GOAT Lite", storageGb: 64, priceCents: 34900, supports5g: false, esimCapable: false, inStock: 3 },
];
const plans = [{ id: "goat-basic", name: "GOAT Basic", monthlyCents: 2500, dataGb: 5, requires5g: false }];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function mockApi(orderResponse: Response) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    if (url === "/api/phones") return jsonResponse(phones);
    if (url === "/api/plans") return jsonResponse(plans);
    if (url === "/api/orders") return orderResponse;
    throw new Error(`Unexpected request ${url}`);
  });
}

describe("App", () => {
  it("loads phones and plans, then places an order", async () => {
    const fetchMock = mockApi(jsonResponse({ id: "GOAT-1000", total: { amountCents: 37692, currency: "USD" } }, 201));
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole("heading", { name: "GOAT Lite" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Place order" }));

    expect(await screen.findByText("Order GOAT-1000 placed. Total $376.92.")).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.find(([url]) => url === "/api/orders")!;
    expect(JSON.parse(String(init?.body))).toEqual({
      customerId: "web-customer",
      planId: "goat-basic",
      items: [{ sku: "GOAT-LITE-64", quantity: 1 }],
    });
  });

  it("shows the API error when an order fails", async () => {
    mockApi(jsonResponse({ error: "Only 3 GOAT-LITE-64 left" }, 409));
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole("button", { name: "Place order" }));

    expect(await screen.findByText("Could not place order: Only 3 GOAT-LITE-64 left")).toBeInTheDocument();
  });
});
