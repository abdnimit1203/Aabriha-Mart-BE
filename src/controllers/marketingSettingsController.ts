import { Request, Response } from "express";
import { MarketingSettings } from "../models/MarketingSettings";

// Singleton config — same findOne({}) + upsert pattern as
// storefrontConfigController.ts's Announcement/WelcomePopup handlers. Kept
// as its own controller/route (rather than folded into that file) since
// this is tracking/marketing configuration, not storefront CMS content.

export async function getMarketingSettings(req: Request, res: Response) {
  const settings = (await MarketingSettings.findOne({})) ?? { facebookPixelEnabled: false, facebookPixelId: "" };
  res.json(settings);
}

export async function updateMarketingSettings(req: Request, res: Response) {
  const { facebookPixelEnabled, facebookPixelId } = req.body as {
    facebookPixelEnabled?: boolean;
    facebookPixelId?: string;
  };
  const settings = await MarketingSettings.findOneAndUpdate(
    {},
    {
      facebookPixelEnabled: Boolean(facebookPixelEnabled),
      facebookPixelId: String(facebookPixelId ?? "").trim(),
    },
    { new: true, upsert: true, runValidators: true }
  );
  res.json(settings);
}
