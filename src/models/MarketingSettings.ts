import { Schema, model } from "mongoose";

// Singleton config, same pattern as Announcement/WelcomePopup — exactly one
// document, read/written via findOne({}) + upsert. A Facebook Pixel ID is
// not a secret (it's publicly visible in the rendered page of any site that
// uses one), so this is fine to expose via a public GET the same way those
// two are — that's also what lets the ID be changed/cleared without a
// redeploy.
export interface IMarketingSettings {
  facebookPixelEnabled: boolean;
  facebookPixelId: string;
}

const marketingSettingsSchema = new Schema<IMarketingSettings>(
  {
    facebookPixelEnabled: { type: Boolean, default: false },
    facebookPixelId: { type: String, default: "" },
  },
  { timestamps: true }
);

export const MarketingSettings = model<IMarketingSettings>("MarketingSettings", marketingSettingsSchema);
