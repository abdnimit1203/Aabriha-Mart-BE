import rateLimit from "express-rate-limit";
import { env } from "../config/env";

// Automated test runs shouldn't have to account for rate limits; this
// mirrors server.ts's existing `nodeEnv !== "test"` gating convention.
const skipInTest = () => env.nodeEnv === "test";

const baseOptions = {
  windowMs: env.rateLimit.windowMs,
  standardHeaders: true as const,
  legacyHeaders: false,
  skip: skipInTest,
};

export const generalApiLimiter = rateLimit({
  ...baseOptions,
  limit: env.rateLimit.generalMax,
  message: { message: "Too many requests. Please slow down and try again shortly." },
});

// Applied only to POST /api/auth/sync, not the whole auth router — GET/PATCH
// /me is called on ordinary page loads by already-signed-in users and
// shouldn't share a budget with the account-sync endpoint.
export const authSyncLimiter = rateLimit({
  ...baseOptions,
  limit: env.rateLimit.authMax,
  message: { message: "Too many sign-in attempts. Please try again later." },
});

// For write/credential-minting endpoints: Stripe intent creation, ImageKit
// upload-credential issuance, the Telegram test-send button.
export const sensitiveActionLimiter = rateLimit({
  ...baseOptions,
  limit: env.rateLimit.sensitiveMax,
  message: { message: "Too many requests for this action. Please try again later." },
});
