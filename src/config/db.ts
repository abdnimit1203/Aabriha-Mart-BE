import dns from "node:dns";
import mongoose from "mongoose";
import { Request, Response, NextFunction } from "express";
import { env } from "./env";

// Node's own DNS resolver (not the OS's) sometimes fails to reach a
// nameserver for the SRV lookup mongodb+srv:// needs, especially on Windows.
// Pointing it at a public resolver works around that.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

let connectionPromise: Promise<typeof mongoose> | null = null;

export function connectToDatabase(): Promise<typeof mongoose> {
  if (connectionPromise) return connectionPromise;

  mongoose.set("strictQuery", true);
  // Explicit dbName so the target database is correct regardless of whether
  // the connection string's path segment includes one (Atlas connection
  // strings copied from the dashboard often omit it).
  connectionPromise = mongoose.connect(env.mongodbUri, { dbName: "Aabriha-mart" }).catch((err) => {
    // Vercel reuses warm serverless containers across requests, and this
    // promise is cached at module scope for the container's lifetime. If a
    // connection attempt fails (a transient Atlas/network blip) and the
    // rejected promise stayed cached, every request served by this
    // container would replay the same dead rejection forever, with no
    // retry, until the container happened to recycle. Clearing the cache
    // here means the next call gets a fresh connection attempt instead.
    connectionPromise = null;
    throw err;
  });
  return connectionPromise;
}

// Mounted ahead of the API routes so a broken connection is retried on the
// very next incoming request rather than requiring a cold start — the
// module-load connect() in app.ts only ever fires once per container.
export async function ensureDatabaseConnection(req: Request, res: Response, next: NextFunction) {
  try {
    await connectToDatabase();
    next();
  } catch (err) {
    next(err);
  }
}
