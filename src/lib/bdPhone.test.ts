import { describe, it, expect } from "vitest";
import { normalizeBdPhone } from "./bdPhone";

describe("normalizeBdPhone", () => {
  it("accepts the ways customers type a BD mobile", () => {
    for (const input of ["01712345678", "+8801712345678", "8801712345678", "+880 1712-345678", "01712 345678"]) {
      expect(normalizeBdPhone(input)).toBe("01712345678");
    }
  });

  it("rejects non-mobile or wrong-length numbers", () => {
    for (const input of ["0171234567", "017123456789", "01212345678", "02912345678", "abc", "", 1712345678]) {
      expect(normalizeBdPhone(input)).toBeNull();
    }
  });
});
