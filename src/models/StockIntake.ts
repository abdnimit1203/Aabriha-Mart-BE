import { Schema, model, Types } from "mongoose";

// A simple retroactive log of stock the seller bought in — supplier, quantity,
// cost, and when it arrived — recorded after the fact and bumping stock
// immediately on save. Deliberately not a multi-stage purchase-order
// workflow (no draft/ordered/received states): that was scoped down in
// favor of this simpler log during planning.
export interface IStockIntake {
  product: Types.ObjectId;
  variantId?: Types.ObjectId;
  // Snapshots, same reasoning as Order's item snapshots: a product can be
  // renamed or a variant removed later, but this log should keep reading
  // correctly regardless.
  productNameSnapshot: string;
  variantLabelSnapshot?: string;
  supplier: string;
  quantity: number;
  unitCost: number;
  note?: string;
  // Optional photo of the delivery/receipt/invoice — documentation for the
  // log entry, not a product photo, so it's never touched by Product.images.
  image?: string;
  // When the stock actually arrived — distinct from createdAt (when the log
  // entry itself was recorded), since this is explicitly a *retroactive* log.
  intakeDate: Date;
  recordedBy: Types.ObjectId;
}

const stockIntakeSchema = new Schema<IStockIntake>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId },
    productNameSnapshot: { type: String, required: true },
    variantLabelSnapshot: { type: String },
    supplier: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 },
    note: { type: String },
    image: { type: String },
    intakeDate: { type: Date, required: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

stockIntakeSchema.index({ product: 1, intakeDate: -1 });
stockIntakeSchema.index({ intakeDate: -1 });

export const StockIntake = model<IStockIntake>("StockIntake", stockIntakeSchema);
