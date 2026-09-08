import { Request, Response } from "express";
import { PaymentSettings } from "../models/PaymentSettings";

export async function getPaymentSettings(req: Request, res: Response) {
  const settings = (await PaymentSettings.findOne({})) ?? {
    bkashEnabled: true,
    bkashQrImage: undefined,
    nagadEnabled: true,
    nagadQrImage: undefined,
    stripeEnabled: true,
  };
  res.json(settings);
}

export async function updatePaymentSettings(req: Request, res: Response) {
  const { bkashEnabled, bkashQrImage, nagadEnabled, nagadQrImage, stripeEnabled } = req.body as {
    bkashEnabled?: boolean;
    bkashQrImage?: string | null;
    nagadEnabled?: boolean;
    nagadQrImage?: string | null;
    stripeEnabled?: boolean;
  };
  const settings = await PaymentSettings.findOneAndUpdate(
    {},
    {
      bkashEnabled: Boolean(bkashEnabled),
      bkashQrImage: bkashQrImage || undefined,
      nagadEnabled: Boolean(nagadEnabled),
      nagadQrImage: nagadQrImage || undefined,
      stripeEnabled: Boolean(stripeEnabled),
    },
    { new: true, upsert: true, runValidators: true }
  );
  res.json(settings);
}
