import { beforeEach, describe, expect, it } from "vitest";
import { closeTicket, listTickets, openTicket, priorityFor, resetTickets } from "../src/support/tickets";

describe("support tickets", () => {
  beforeEach(() => resetTickets());

  it("marks network outages as high priority", () => {
    expect(priorityFor("network", "Outage downtown")).toBe("high");
  });

  it("marks missing orders as high priority", () => {
    expect(priorityFor("order", "Package not delivered")).toBe("high");
  });

  it("opens and closes a ticket", () => {
    const ticket = openTicket({ customerId: "c-1", category: "billing", subject: "Double charge" });
    expect(ticket.priority).toBe("normal");
    expect(closeTicket(ticket.id).status).toBe("closed");
    expect(listTickets()).toHaveLength(1);
  });

  it("rejects an unknown category", () => {
    expect(() =>
      openTicket({ customerId: "c-1", category: "other" as never, subject: "Hi" }),
    ).toThrow(/Unknown category/);
  });
});
