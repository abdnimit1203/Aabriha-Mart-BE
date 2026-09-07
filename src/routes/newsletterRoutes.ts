import { Router } from "express";
import { subscribeNewsletter } from "../controllers/newsletterController";

export const newsletterRoutes = Router();

newsletterRoutes.post("/subscribe", subscribeNewsletter);
