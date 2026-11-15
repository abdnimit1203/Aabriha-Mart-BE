import { Request, Response } from "express";
import { waitUntil } from "@vercel/functions";
import { StoreContactSettings, STORE_CONTACT_FIELDS, IStoreContactSettings } from "../models/StoreContactSettings";
import { HttpError } from "../middleware/errorHandler";
import { env } from "../config/env";
import { revalidateStorefront } from "../services/storefrontRevalidate";

function emptySettings(): IStoreContactSettings {
  return Object.fromEntries(STORE_CONTACT_FIELDS.map((k) => [k, ""])) as unknown as IStoreContactSettings;
}

function pick(doc: Partial<IStoreContactSettings> | null): IStoreContactSettings {
  const base = emptySettings();
  if (!doc) return base;
  for (const k of STORE_CONTACT_FIELDS) base[k] = String(doc[k] ?? "");
  return base;
}

export async function getStoreContactSettings(req: Request, res: Response) {
  const doc = await StoreContactSettings.findOne({}).lean();
  res.json(pick(doc));
}

const URL_FIELDS: (keyof IStoreContactSettings)[] = ["facebookUrl", "instagramUrl", "tiktokUrl", "youtubeUrl"];

export async function updateStoreContactSettings(req: Request, res: Response) {
  const body = req.body as Partial<Record<keyof IStoreContactSettings, unknown>>;
  const update = emptySettings();
  for (const k of STORE_CONTACT_FIELDS) update[k] = String(body[k] ?? "").trim().slice(0, 300);

  // WhatsApp links need digits only (wa.me/8801...). Accept what an owner
  // naturally types ("+880 1712-345678") and normalise it here.
  update.whatsappNumber = update.whatsappNumber.replace(/\D/g, "");
  if (update.whatsappNumber && update.whatsappNumber.length < 10) {
    throw new HttpError(400, "WhatsApp number looks too short. Include the country code, e.g. 8801712345678.");
  }
  if (update.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(update.email)) {
    throw new HttpError(400, "That email address doesn't look right.");
  }
  for (const k of URL_FIELDS) {
    const v = update[k];
    if (v && !/^https?:\/\//i.test(v)) update[k] = `https://${v}`;
  }

  const doc = await StoreContactSettings.findOneAndUpdate({}, update, { new: true, upsert: true, runValidators: true }).lean();

  // The storefront caches these (footer on every page); purge so the change
  // shows on the next load instead of after the cache window.
  if (env.isVercel) waitUntil(revalidateStorefront(["store-contact"]));
  else void revalidateStorefront(["store-contact"]);

  res.json(pick(doc));
}
