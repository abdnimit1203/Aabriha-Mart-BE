// Turns user search text into a safe literal for MongoDB $regex: special
// characters are escaped (so "a+(b" can't become a slow or broken pattern)
// and length is capped. Use for every $regex built from request input.
export function safeSearchRegex(input: unknown, maxLength = 100): string {
  return String(input ?? "")
    .slice(0, maxLength)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
