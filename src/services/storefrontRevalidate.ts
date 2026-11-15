import { env } from "../config/env";

/** Asks the Next.js storefront to purge cached data by tag. Best-effort:
 * a missing secret or an unreachable storefront only means the change
 * shows up after the storefront's own time-based revalidation instead. */
export async function revalidateStorefront(tags: string[]): Promise<void> {
  if (!env.revalidateSecret || !env.frontendUrl) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    await fetch(`${env.frontendUrl}/api/revalidate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-revalidate-secret": env.revalidateSecret },
      body: JSON.stringify({ tags }),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch (err) {
    console.warn("[revalidate] storefront purge failed:", (err as Error).message);
  }
}
