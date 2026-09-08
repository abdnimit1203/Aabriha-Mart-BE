import { Schema, model } from "mongoose";

// Singleton config, same findOne({}) + upsert pattern as
// MarketingSettings/PaymentSettings — exactly one document. Only the
// storefront's --primary/--primary-strong accent is customizable here; the
// admin dashboard deliberately keeps its own fixed blue regardless (see the
// .admin-shell comment in globals.css) — an operational tool shouldn't
// change color just because the storefront's brand accent did.
export interface IThemeSettings {
  primaryColor: string;
}

const themeSettingsSchema = new Schema<IThemeSettings>(
  {
    primaryColor: { type: String, default: "#4ea8de" },
  },
  { timestamps: true }
);

export const ThemeSettings = model<IThemeSettings>("ThemeSettings", themeSettingsSchema);
