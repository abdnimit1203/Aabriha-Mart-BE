import dotenv from "dotenv";

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

// "||" not "??": a blank dashboard env var can resolve to an empty string
// rather than truly unset — "".split(",") is [""], which would make CORS
// reject every real origin instead of falling back to the default.
const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000").split(",").map((o) => o.trim());

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  mongodbUri: required("MONGODB_URI", "mongodb://localhost:27017/aabriha-mart"),
  corsOrigins,
  // The canonical frontend origin for building outbound links (currently
  // just the Telegram "View Order" button) — a distinct concept from
  // corsOrigins (which is about who's *allowed to call this API*, not
  // where the frontend lives), even though they're usually the same value.
  // Falls back to the first CORS origin so existing setups keep working
  // without an immediate .env change, but should be set explicitly in
  // production (the real Vercel URL).
  frontendUrl: (process.env.FRONTEND_URL?.trim() || corsOrigins[0] || "").replace(/\/+$/, ""),
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID ?? "",
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "",
    // Defensive against how a hosting dashboard's env var UI may have stored
    // this: trims stray surrounding whitespace, strips a leading/trailing
    // quote character if one got pasted in literally (dotenv strips quotes
    // from a local .env file automatically, but a dashboard UI doesn't),
    // normalizes Windows CRLF if the value has real line breaks, and
    // converts literal "\n" escape sequences to real newlines.
    privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? "")
      .trim()
      .replace(/^"|"$/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\\n/g, "\n"),
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  },
  imagekit: {
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY ?? "",
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY ?? "",
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT ?? "",
  },
  telegram: {
    // Optional — the whole feature degrades to "disabled" when unset. Never
    // stored in Mongo, never returned from any API response (see
    // notificationSettingsController).
    botToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  },
  // Shared secret for telling the storefront to drop a cached value (theme
  // colour today). Optional: when unset, the storefront just waits for its
  // own time-based revalidation instead.
  revalidateSecret: process.env.REVALIDATE_SECRET?.trim() ?? "",
  isVercel: Boolean(process.env.VERCEL),
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000),
    // General baseline for all /api traffic — generous enough that normal
    // storefront browsing (product/category/filter fetches, pagination)
    // never trips it; it exists to blunt scraping/DoS, not throttle users.
    generalMax: Number(process.env.RATE_LIMIT_GENERAL_MAX ?? 600),
    // POST /api/auth/sync specifically — the account-creation-adjacent
    // endpoint hit once per sign-in, so a real user never gets near this.
    authMax: Number(process.env.RATE_LIMIT_AUTH_MAX ?? 20),
    // Write/credential-minting endpoints worth their own tighter cap:
    // Stripe intent creation, ImageKit upload-credential issuance, the
    // Telegram test-send button.
    sensitiveMax: Number(process.env.RATE_LIMIT_SENSITIVE_MAX ?? 60),
  },
};
