import { Request, Response } from "express";
import { BlockedPhone } from "../models/BlockedPhone";
import { HttpError } from "../middleware/errorHandler";
import { normalizeBdPhone } from "../lib/bdPhone";

export async function listBlockedPhones(_req: Request, res: Response) {
  const phones = await BlockedPhone.find().sort({ createdAt: -1 }).lean();
  res.json({ phones });
}

export async function addBlockedPhone(req: Request, res: Response) {
  const phone = normalizeBdPhone(req.body?.phone);
  if (!phone) throw new HttpError(400, "Enter a valid Bangladeshi mobile number, e.g. 01712345678.");
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim().slice(0, 200) : undefined;
  const doc = await BlockedPhone.findOneAndUpdate({ phone }, { phone, reason }, { upsert: true, new: true });
  res.status(201).json(doc);
}

export async function removeBlockedPhone(req: Request, res: Response) {
  const doc = await BlockedPhone.findByIdAndDelete(req.params.id);
  if (!doc) throw new HttpError(404, "That number isn't blocked.");
  res.status(204).send();
}
