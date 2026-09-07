import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { listTestimonials, createTestimonial, updateTestimonial, deleteTestimonial } from "../controllers/testimonialController";

export const testimonialRoutes = Router();

testimonialRoutes.get("/", listTestimonials);

testimonialRoutes.post("/", requireAuth, requireRole("super_admin"), createTestimonial);
testimonialRoutes.patch("/:id", requireAuth, requireRole("super_admin"), updateTestimonial);
testimonialRoutes.delete("/:id", requireAuth, requireRole("super_admin"), deleteTestimonial);
