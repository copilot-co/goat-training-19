import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { activateEsim, resetEsim } from "../src/esim/esim";

describe("eSIM activation", () => {
  const app = createApp();

  beforeEach(() => resetEsim());

  it("activates an eSIM capable phone", async () => {
    const response = await request(app)
      .post("/api/esim/activations")
      .send({ customerId: "c-1", sku: "GOAT-X1-128", planId: "goat-plus" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ id: "ESIM-1", status: "pending" });
    expect(response.body.activationCode).toBe("LPA:1$esim.goat.example$GOAT-ESIM-1");

    const lookup = await request(app).get("/api/esim/activations/ESIM-1");
    expect(lookup.body.sku).toBe("GOAT-X1-128");
  });

  it("rejects a phone without eSIM", async () => {
    const response = await request(app)
      .post("/api/esim/activations")
      .send({ customerId: "c-1", sku: "GOAT-LITE-64", planId: "goat-basic" });
    expect(response.status).toBe(400);
  });

  it("returns 404 for an unknown plan", async () => {
    const response = await request(app)
      .post("/api/esim/activations")
      .send({ customerId: "c-1", sku: "GOAT-X1-128", planId: "nope" });
    expect(response.status).toBe(404);
  });

  it("returns 404 for an unknown activation", async () => {
    const response = await request(app).get("/api/esim/activations/ESIM-99");
    expect(response.status).toBe(404);
  });

  it("requires a customer", () => {
    expect(() => activateEsim({ customerId: "", sku: "GOAT-X1-128", planId: "goat-plus" })).toThrow(
      /customerId/,
    );
  });
});
