// Bangladeshi mobile numbers: 01[3-9] + 8 digits (11 digits total).
// Accepts what customers naturally type ("+880 1712-345678", "8801712345678",
// "01712 345678") and returns the canonical "01712345678", or null if it
// isn't a real BD mobile number. Store and compare phones only in this form.
export function normalizeBdPhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880")) digits = digits.slice(2); // 8801... -> 01...
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}
