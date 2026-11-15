import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getStoreContactSettings, updateStoreContactSettings } from "../controllers/storeContactSettingsController";

export const storeContactSettingsRoutes = Router();

// Public GET: phone, WhatsApp, email and socials are printed on every
// storefront page anyway. Write is Super Admin only, same as the other
// business settings.
storeContactSettingsRoutes.get("/", getStoreContactSettings);
storeContactSettingsRoutes.put("/", requireAuth, requireRole("super_admin"), updateStoreContactSettings);
