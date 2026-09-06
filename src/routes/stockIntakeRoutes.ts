import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { listStockIntakes, createStockIntake } from "../controllers/stockIntakeController";

export const stockIntakeRoutes = Router();

// Same gating as product stock adjustment (productRoutes.ts) — Order Manager
// can log stock intake same as they can nudge stock via the manual adjuster,
// but neither creates/edits/deletes products themselves.
stockIntakeRoutes.get("/", requireAuth, requireRole("super_admin", "order_manager"), listStockIntakes);
stockIntakeRoutes.post("/", requireAuth, requireRole("super_admin", "order_manager"), createStockIntake);
