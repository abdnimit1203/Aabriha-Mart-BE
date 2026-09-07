import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { getPaymentSettings, updatePaymentSettings } from "../controllers/paymentSettingsController";

export const paymentSettingsRoutes = Router();

// Public GET — checkout needs this to decide which gateways/QR codes to
// show before the customer signs in. Write is Super Admin only, same
// reasoning as NotificationSettings/MarketingSettings.
paymentSettingsRoutes.get("/", getPaymentSettings);
paymentSettingsRoutes.put("/", requireAuth, requireRole("super_admin"), updatePaymentSettings);
