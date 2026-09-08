import { Request, Response } from "express";
import { ThemeSettings } from "../models/ThemeSettings";
import { HttpError } from "../middleware/errorHandler";
import { darken, isValidHexColor } from "../lib/color";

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
  res.json({ primaryColor: settings.primaryColor, primaryColorStrong: darken(settings.primaryColor) });
}
