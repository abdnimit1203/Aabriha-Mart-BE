import { Schema, model } from "mongoose";

// Singleton config, same findOne({}) + upsert pattern as MarketingSettings.
// Everything here is public by nature (it's printed in the footer and on the
// Contact page), so a public GET is fine. It lives in the database rather
// than env vars so the shop owner can change a phone number or support
// hours from the dashboard without touching code or redeploying.
export interface IStoreContactSettings {
  hotline: string; // shown as text + tap-to-call, e.g. "01XXX-XXXXXX"
  whatsappNumber: string; // digits with country code, e.g. "8801XXXXXXXXX"
  email: string;
  address: string;
  supportHours: string; // free text, e.g. "Sat to Thu, 10 AM to 8 PM"
  tradeLicense: string; // optional footer line, e.g. "Trade License No. 12345"
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
}

const str = { type: String, default: "", trim: true };

const storeContactSettingsSchema = new Schema<IStoreContactSettings>(
  {
    hotline: str,
    whatsappNumber: str,
    email: str,
    address: str,
    supportHours: str,
    tradeLicense: str,
    facebookUrl: str,
    instagramUrl: str,
    tiktokUrl: str,
    youtubeUrl: str,
  },
  { timestamps: true }
);

export const StoreContactSettings = model<IStoreContactSettings>("StoreContactSettings", storeContactSettingsSchema);

export const STORE_CONTACT_FIELDS: (keyof IStoreContactSettings)[] = [
  "hotline",
  "whatsappNumber",
  "email",
  "address",
  "supportHours",
  "tradeLicense",
  "facebookUrl",
  "instagramUrl",
  "tiktokUrl",
  "youtubeUrl",
];
