import { describe, it, expect } from "vitest";
import { safeSearchRegex } from "./escapeRegex";

describe("safeSearchRegex", () => {
  it("escapes regex syntax so it matches literally", () => {
    const pattern = new RegExp(safeSearchRegex("a+(b"));
    expect(pattern.test("xa+(by")).toBe(true);
    expect(pattern.test("aab")).toBe(false);
  });
  it("caps length", () => {
    expect(safeSearchRegex("x".repeat(500)).length).toBe(100);
  });
});
