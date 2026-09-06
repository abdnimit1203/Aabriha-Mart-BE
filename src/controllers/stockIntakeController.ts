import { Response } from "express";
import { Types } from "mongoose";
import { StockIntake } from "../models/StockIntake";
import { Product, IVariant } from "../models/Product";
import { HttpError } from "../middleware/errorHandler";
import { AuthedRequest } from "../middleware/auth";

interface CreateStockIntakeBody {
  product: string;
  variantId?: string;
  supplier: string;
  quantity: number;
  unitCost: number;
  note?: string;
  intakeDate: string;
  image?: string;
}

function variantLabel(variant: IVariant): string {
  return Object.values(variant.attributes ?? {}).filter(Boolean).join(" • ") || variant.sku;
}

export async function createStockIntake(req: AuthedRequest, res: Response) {
  const { product: productId, variantId, supplier, quantity, unitCost, note, intakeDate, image } = req.body as CreateStockIntakeBody;

  if (!supplier?.trim()) throw new HttpError(400, "Supplier is required.");
  if (!Number.isFinite(quantity) || quantity <= 0) throw new HttpError(400, "Quantity must be a positive number.");
  if (!Number.isFinite(unitCost) || unitCost < 0) throw new HttpError(400, "Unit cost must be zero or more.");
  if (!intakeDate || Number.isNaN(new Date(intakeDate).getTime())) throw new HttpError(400, "A valid intake date is required.");

  const product = await Product.findById(productId);
  if (!product) throw new HttpError(404, "Product not found.");

  let variant: IVariant | undefined;
  if (variantId) {
    variant = product.variants.find((v) => String(v._id) === variantId);
    if (!variant) throw new HttpError(404, "Variant not found.");
    variant.stock += quantity;
  } else {
    product.stock = (product.stock ?? 0) + quantity;
  }
  await product.save();

  const intake = await StockIntake.create({
    product: product._id,
    variantId: variant?._id,
    productNameSnapshot: product.name,
    variantLabelSnapshot: variant ? variantLabel(variant) : undefined,
    supplier: supplier.trim(),
    quantity,
    unitCost,
    note: note?.trim() || undefined,
    intakeDate: new Date(intakeDate),
    image: image || undefined,
    recordedBy: req.userId,
  });

  res.status(201).json({ intake, product });
}

export async function listStockIntakes(req: AuthedRequest, res: Response) {
  const { product, page = "1", limit = "20" } = req.query as Record<string, string>;

  const filter: Record<string, unknown> = {};
  if (product && Types.ObjectId.isValid(product)) filter.product = product;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [total, intakes] = await Promise.all([
    StockIntake.countDocuments(filter),
    StockIntake.find(filter).populate("recordedBy", "username").sort({ intakeDate: -1 }).skip(skip).limit(limitNum),
  ]);

  res.json({ intakes, total, page: pageNum, limit: limitNum });
}
