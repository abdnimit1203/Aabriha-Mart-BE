import { Request, Response } from "express";
import { ThemeSettings } from "../models/ThemeSettings";
import { HttpError } from "../middleware/errorHandler";
import { waitUntil } from "@vercel/functions";
import { darken, isValidHexColor } from "../lib/color";
import { env } from "../config/env";
import { revalidateStorefront } from "../services/storefrontRevalidate";

const DEFAULT_PRIMARY = "#4ea8de";

export async function getThemeSettings(req: Request, res: Response) {
  const settings = await ThemeSettings.findOne({});
  const primaryColor = settings?.primaryColor ?? DEFAULT_PRIMARY;
  res.json({ primaryColor, primaryColorStrong: darken(primaryColor) });
}

export async function updateThemeSettings(req: Request, res: Response) {
  const { primaryColor } = req.body as { primaryColor?: string };
  if (!primaryColor || !isValidHexColor(primaryColor)) {
    throw new HttpError(400, "primaryColor must be a hex color like #4ea8de.");
  }
  const settings = await ThemeSettings.findOneAndUpdate({}, { primaryColor }, { new: true, upsert: true, runValidators: true });
  // Fire-and-forget: the storefront caches the colour, so tell it to drop
  // that cache now rather than making the admin wait for the time window.
  // waitUntil keeps the serverless function alive long enough to deliver it.
  if (env.isVercel) {
    waitUntil(revalidateStorefront(["theme-settings"]));
  } else {
    void revalidateStorefront(["theme-settings"]);
  }
  res.json({ primaryColor: settings.primaryColor, primaryColorStrong: darken(settings.primaryColor) });
}
