import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { sensitiveActionLimiter } from "../middleware/rateLimit";
import { getImagekitAuth } from "../controllers/uploadController";

export const uploadRoutes = Router();

uploadRoutes.get("/imagekit-auth", sensitiveActionLimiter, requireAuth, getImagekitAuth);
