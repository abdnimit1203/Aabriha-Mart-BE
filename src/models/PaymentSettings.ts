import { Schema, model } from "mongoose";

// Singleton config, same pattern as MarketingSettings/Announcement — exactly
// one document, read/written via findOne({}) + upsert. Merchant numbers stay
// in FE env vars (unchanged) — this only covers what genuinely needs to
// change without a redeploy: whether each gateway is offered at checkout,
// and its QR code image (uploaded/replaced/removed by Super Admin at will).
export interface IPaymentSettings {
  bkashEnabled: boolean;
  bkashQrImage?: string;
  nagadEnabled: boolean;
  nagadQrImage?: string;
  // No QR image — card payments go through Stripe's own embedded form, not
  // a scan-to-pay flow, so this is just an on/off switch.
  stripeEnabled: boolean;
}

const paymentSettingsSchema = new Schema<IPaymentSettings>(
  {
    bkashEnabled: { type: Boolean, default: true },
    bkashQrImage: { type: String },
    nagadEnabled: { type: Boolean, default: true },
    nagadQrImage: { type: String },
    stripeEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PaymentSettings = model<IPaymentSettings>("PaymentSettings", paymentSettingsSchema);
