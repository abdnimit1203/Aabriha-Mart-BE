import { Router } from "express";
import { requireAuth, requireRole, optionalAuth } from "../middleware/auth";
import {
  listProducts,
  getProduct,
  getPopularProducts,
  getPriceRange,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
} from "../controllers/productController";

export const productRoutes = Router();

// Public: storefront browsing. /popular and /price-range must come before
// the /:id catch-all. optionalAuth lets the admin dashboard (which sends its
// token) see inactive products through these same routes; anonymous
// callers only ever get active ones (enforced in the controller).
productRoutes.get("/", optionalAuth, listProducts);
productRoutes.get("/popular", getPopularProducts);
productRoutes.get("/price-range", getPriceRange);
productRoutes.get("/:id", optionalAuth, getProduct);

productRoutes.post("/", requireAuth, requireRole("super_admin"), createProduct);
productRoutes.patch("/:id", requireAuth, requireRole("super_admin"), updateProduct);
productRoutes.delete("/:id", requireAuth, requireRole("super_admin"), deleteProduct);

// Order Manager can adjust stock, but not create/edit/delete products.
productRoutes.post("/:id/stock", requireAuth, requireRole("super_admin", "order_manager"), adjustStock);
