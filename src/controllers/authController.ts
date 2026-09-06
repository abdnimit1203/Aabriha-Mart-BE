import { Response } from "express";
import { User } from "../models/User";
import { HttpError } from "../middleware/errorHandler";
import { FirebaseAuthedRequest, AuthedRequest } from "../middleware/auth";

// A plain fallback when there's genuinely nothing better to call someone —
// no name typed, no Google display name on the token either (a plain
// email/password sign-up never carries one). Not derived from the email
// address: an email local-part ("abdullahibneali152") is exactly the kind
// of not-a-real-name string this field is meant to stop being.
const DEFAULT_NAME = "New Customer";

// Called right after Firebase sign-up/sign-in to create or fetch the matching
// Mongo profile. Google sign-in supplies a real display name on the token
// (req.firebaseName) — used when the client didn't send one explicitly.
// Plain email/password sign-up always sends one from its own signup form.
//
// Two concurrent calls for the same firebaseUid (a retried request, a second
// tab) must never create two profiles or let one silently overwrite the
// other's data. findOneAndUpdate's upsert is atomic — Mongo serializes
// concurrent upserts on the same query, so exactly one document is created
// no matter how many calls race here. Name/phone changes on an
// already-created profile go through updateMe, not this endpoint.
export async function syncProfile(req: FirebaseAuthedRequest, res: Response) {
  const { name, phone } = req.body as { name?: string; phone?: string };

  if (!req.firebaseEmail) {
    throw new HttpError(400, "This account has no email on file.");
  }

  const user = await User.findOneAndUpdate(
    { firebaseUid: req.firebaseUid, isDeleted: false },
    {
      $setOnInsert: {
        firebaseUid: req.firebaseUid,
        name: name?.trim() || req.firebaseName?.trim() || DEFAULT_NAME,
        email: req.firebaseEmail,
        phone: phone ?? "",
      },
      $set: { emailVerified: Boolean(req.firebaseEmailVerified) },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json(user);
}

// Firebase's own verification status only ever reaches Mongo at profile
// creation (syncProfile) — a user who verifies their email afterward (in a
// separate tab, from the emailed link) has nothing that writes that change
// back to our stored copy. Every authenticated read self-heals that one
// field: if the *current* token says verified but our stored copy doesn't,
// bring it in line. Cheap (a single boolean) and correct regardless of
// when/how the client asks.
export async function getMe(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(404, "Profile not found.");

  if (req.firebaseEmailVerified && !user.emailVerified) {
    user.emailVerified = true;
    await user.save();
  }

  res.json(user);
}

export async function updateMe(req: AuthedRequest, res: Response) {
  const { name, phone, profileImage, defaultAddress } = req.body as {
    name?: string;
    phone?: string;
    profileImage?: string;
    defaultAddress?: unknown;
  };

  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(404, "Profile not found.");

  if (name?.trim()) user.name = name.trim();
  if (phone !== undefined) user.phone = phone;
  if (profileImage !== undefined) user.profileImage = profileImage;
  if (defaultAddress) user.defaultAddress = defaultAddress as typeof user.defaultAddress;

  await user.save();
  res.json(user);
}
