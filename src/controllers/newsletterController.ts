import { Request, Response } from "express";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber";
import { HttpError } from "../middleware/errorHandler";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeNewsletter(req: Request, res: Response) {
  const { email } = req.body as { email?: string };
  const trimmed = email?.trim().toLowerCase() ?? "";
  if (!EMAIL_RE.test(trimmed)) {
    throw new HttpError(400, "Please enter a valid email address.");
  }

  // Resubscribing with the same address is a normal, harmless case (not an
  // error) — upsert so it's idempotent either way.
  await NewsletterSubscriber.findOneAndUpdate(
    { email: trimmed },
    { $setOnInsert: { email: trimmed, subscribedAt: new Date() } },
    { upsert: true }
  );
  res.status(201).json({ message: "Subscribed." });
}
