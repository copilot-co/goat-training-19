import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import { createInvoice } from "./billing/invoice";
import { getPhone, listPhones } from "./catalog/phones";
import { activateEsim, getActivation } from "./esim/esim";
import { availableUnits, stockBySite } from "./inventory/inventory";
import { checkout, getOrder, listOrders } from "./orders/orders";
import { listPlans } from "./plans/plans";
import { isHttpError } from "./shared/errors";
import { closeTicket, listTickets, openTicket } from "./support/tickets";

export interface AppOptions {
  /** Directory with the built storefront. Defaults to web/dist (output of `npm run build:web`). */
  staticDir?: string;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  app.use(express.json());
  app.use(express.static(options.staticDir ?? path.join(__dirname, "..", "web", "dist")));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", company: "GOAT" });
  });

  app.get("/api/phones", (_req, res) => {
    res.json(listPhones().map((phone) => ({ ...phone, inStock: availableUnits(phone.sku) })));
  });

  app.get("/api/phones/:sku", (req, res) => {
    const phone = getPhone(req.params.sku);
    res.json({ ...phone, stock: stockBySite(phone.sku) });
  });

  app.get("/api/plans", (_req, res) => {
    res.json(listPlans());
  });

  app.post("/api/orders", (req, res) => {
    res.status(201).json(checkout(req.body));
  });

  app.get("/api/orders", (_req, res) => {
    res.json(listOrders());
  });

  app.get("/api/orders/:id", (req, res) => {
    res.json(getOrder(req.params.id));
  });

  app.get("/api/orders/:id/invoice", (req, res) => {
    res.json(createInvoice(getOrder(req.params.id)));
  });

  app.post("/api/esim/activations", (req, res) => {
    res.status(201).json(activateEsim(req.body));
  });

  app.get("/api/esim/activations/:id", (req, res) => {
    res.json(getActivation(req.params.id));
  });

  app.get("/api/tickets", (_req, res) => {
    res.json(listTickets());
  });

  app.post("/api/tickets", (req, res) => {
    res.status(201).json(openTicket(req.body));
  });

  app.post("/api/tickets/:id/close", (req, res) => {
    res.json(closeTicket(req.params.id));
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (isHttpError(error)) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
