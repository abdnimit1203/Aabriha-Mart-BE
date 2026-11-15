import { Request, Response } from "express";
import { DeliveryRate } from "../models/DeliveryRate";

// Public, read-only: the storefront's Shipping & Delivery page shows the
// real charge table instead of a vague "calculated at checkout". Nothing
// sensitive here; it's the same number every shopper sees at checkout.
export async function getDeliveryRates(req: Request, res: Response) {
  const rates = await DeliveryRate.find({}).sort({ zone: 1 });
  res.json(
    rates.map((r) => ({
      zone: r.zone,
      baseCharge: r.baseCharge,
      thresholdGrams: r.thresholdGrams,
      perKgCharge: r.perKgCharge,
    }))
  );
}
