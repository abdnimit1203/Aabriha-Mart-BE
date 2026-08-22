// Vercel serverless entry point. Reuses src/server.ts's existing default
// export (which already connects to MongoDB and skips app.listen() when
// env.isVercel is true) rather than duplicating that setup here.
export { default } from "../src/server";
