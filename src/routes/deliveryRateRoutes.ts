import { Router } from "express";
import { getDeliveryRates } from "../controllers/deliveryRateController";

export const deliveryRateRoutes = Router();

deliveryRateRoutes.get("/", getDeliveryRates);
