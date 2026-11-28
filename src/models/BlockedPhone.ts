import { Schema, model } from "mongoose";

// Phone numbers the shop has blocked from Cash on Delivery (repeat fake /
// refused orders). Stored normalised ("01XXXXXXXXX", see lib/bdPhone.ts).
// Prepaid methods (bKash/Nagad/card) stay allowed: a blocked number can
// still buy, it just can't make the shop pay for a parcel it won't accept.
export interface IBlockedPhone {
  phone: string;
  reason?: string;
}

const blockedPhoneSchema = new Schema<IBlockedPhone>(
  {
    phone: { type: String, required: true, unique: true, trim: true },
    reason: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

export const BlockedPhone = model<IBlockedPhone>("BlockedPhone", blockedPhoneSchema);
