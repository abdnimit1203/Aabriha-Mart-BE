import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { listBlockedPhones, addBlockedPhone, removeBlockedPhone } from "../controllers/blockedPhoneController";

// Super Admin only, like the other business settings.
export const blockedPhoneRoutes = Router();

blockedPhoneRoutes.use(requireAuth, requireRole("super_admin"));
blockedPhoneRoutes.get("/", listBlockedPhones);
blockedPhoneRoutes.post("/", addBlockedPhone);
blockedPhoneRoutes.delete("/:id", removeBlockedPhone);
