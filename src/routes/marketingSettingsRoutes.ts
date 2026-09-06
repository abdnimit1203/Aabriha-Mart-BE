import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getMarketingSettings, updateMarketingSettings } from "../controllers/marketingSettingsController";

export const marketingSettingsRoutes = Router();

// Public GET — a Pixel ID isn't a secret, and the storefront needs to read
// it at runtime to decide whether/what to load. Write is Super Admin only,
// same reasoning as NotificationSettings: business-adjacent configuration,
// not an operations task.
marketingSettingsRoutes.get("/", getMarketingSettings);
marketingSettingsRoutes.put("/", requireAuth, requireRole("super_admin"), updateMarketingSettings);
