import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getThemeSettings, updateThemeSettings } from "../controllers/themeSettingsController";

export const themeSettingsRoutes = Router();

// Public GET — the storefront needs this on every visit to paint the right
// accent color, before any admin/auth context exists. Write is Super Admin
// only, same reasoning as every other settings model.
themeSettingsRoutes.get("/", getThemeSettings);
themeSettingsRoutes.put("/", requireAuth, requireRole("super_admin"), updateThemeSettings);
