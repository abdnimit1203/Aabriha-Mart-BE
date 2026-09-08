import { Request, Response } from "express";
import { Category } from "../models/Category";
import { Product } from "../models/Product";
import { HttpError } from "../middleware/errorHandler";

export async function listCategories(req: Request, res: Response) {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
  res.json(categories);
}

// Leaf-level counts only (however a product is actually categorized) — a
// parent category's own total is the sum across itself + its descendants,
// which the frontend already knows how to compute (the same
// collectIds/tree-walk the checkbox sidebar uses for its own selection
// state), so this doesn't duplicate that tree logic here. Active products
// only, matching what a customer can actually see.
export async function getCategoryCounts(req: Request, res: Response) {
  const counts = await Product.aggregate([
    { $match: { status: "active" } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const result: Record<string, number> = {};
  for (const row of counts) {
    if (row._id) result[String(row._id)] = row.count;
  }
  res.json(result);
}

export async function createCategory(req: Request, res: Response) {
  const { name, slug, parent, image, sortOrder, isActive } = req.body;
  const category = await Category.create({ name, slug, parent: parent || null, image, sortOrder, isActive });
  res.status(201).json(category);
}

export async function updateCategory(req: Request, res: Response) {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!category) throw new HttpError(404, "Category not found.");
  res.json(category);
}

export async function deleteCategory(req: Request, res: Response) {
  const hasChildren = await Category.exists({ parent: req.params.id });
  if (hasChildren) {
    throw new HttpError(400, "Cannot delete a category that has subcategories.");
  }
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new HttpError(404, "Category not found.");
  res.status(204).send();
}
