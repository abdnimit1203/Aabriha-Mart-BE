import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { env } from "./config/env";
import { connectToDatabase, ensureDatabaseConnection } from "./config/db";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";
import { generalApiLimiter } from "./middleware/rateLimit";
import { categoryRoutes } from "./routes/categoryRoutes";
import { productRoutes } from "./routes/productRoutes";
import { deliveryRateRoutes } from "./routes/deliveryRateRoutes";
import { storeContactSettingsRoutes } from "./routes/storeContactSettingsRoutes";
import { authRoutes } from "./routes/authRoutes";
import { uploadRoutes } from "./routes/uploadRoutes";
import { orderRoutes } from "./routes/orderRoutes";
import { heroBannerRoutes } from "./routes/heroBannerRoutes";
import { promotionRoutes } from "./routes/promotionRoutes";
import { announcementRoutes, welcomePopupRoutes } from "./routes/storefrontConfigRoutes";
import { notificationRoutes } from "./routes/notificationRoutes";
import { notificationSettingsRoutes } from "./routes/notificationSettingsRoutes";
import { dashboardRoutes } from "./routes/dashboardRoutes";
import { userRoutes } from "./routes/userRoutes";
import { analyticsRoutes } from "./routes/analyticsRoutes";
import { stockIntakeRoutes } from "./routes/stockIntakeRoutes";
import { marketingSettingsRoutes } from "./routes/marketingSettingsRoutes";
import { paymentSettingsRoutes } from "./routes/paymentSettingsRoutes";
import { themeSettingsRoutes } from "./routes/themeSettingsRoutes";
import { testimonialRoutes } from "./routes/testimonialRoutes";
import { newsletterRoutes } from "./routes/newsletterRoutes";
import { blockedPhoneRoutes } from "./routes/blockedPhoneRoutes";

export const app = express();

// Some Vercel deployments/build configurations pick this file (rather than
// server.ts) as the actual serverless entry point purely by filename
// convention — connecting here too (connectToDatabase is idempotent, a
// cached module-scope promise) means the database still connects correctly
// either way, instead of silently never connecting if this file is used
// without server.ts ever being imported.
connectToDatabase()
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Only one hop (Vercel's edge) sits in front of this app in production, so
// req.ip/X-Forwarded-For can be trusted there; locally there's no proxy at
// all, and trusting XFF from a direct connection would let a client spoof
// its own rate-limit identity.
app.set("trust proxy", env.isVercel ? 1 : false);

app.use(
  helmet({
    // This backend serves JSON only, never HTML/scripts of its own — a
    // content policy protects nothing here and would only get in the way if
    // something like a docs UI is ever mounted on it later.
    contentSecurityPolicy: false,
    // The storefront and admin frontend are a separate origin (different
    // port locally, likely a different subdomain in production) fetching
    // this API directly; the default same-origin CORP would let CORS allow
    // the request through but still block the browser from using the
    // response.
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors({ origin: env.corsOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use("/api", ensureDatabaseConnection);
app.use("/api", generalApiLimiter);

app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/hero-banners", heroBannerRoutes);
app.use("/api/promotions", promotionRoutes);
app.use("/api/announcement", announcementRoutes);
app.use("/api/welcome-popup", welcomePopupRoutes);
app.use("/api/admin/notifications", notificationRoutes);
app.use("/api/admin/notification-settings", notificationSettingsRoutes);
app.use("/api/admin/dashboard", dashboardRoutes);
app.use("/api/admin/users", userRoutes);
app.use("/api/admin/analytics", analyticsRoutes);
app.use("/api/stock-intakes", stockIntakeRoutes);
app.use("/api/marketing-settings", marketingSettingsRoutes);
app.use("/api/payment-settings", paymentSettingsRoutes);
app.use("/api/theme-settings", themeSettingsRoutes);
app.use("/api/delivery-rates", deliveryRateRoutes);
app.use("/api/store-contact", storeContactSettingsRoutes);
app.use("/api/testimonials", testimonialRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/admin/blocked-phones", blockedPhoneRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

// A default export alongside the existing named one: some entry-detection
// conventions (Vercel's zero-config Node.js builder among them) specifically
// require whichever file they pick as the entry to have a default export
// that's a request-handling function.
export default app;
