import { describe, it, expect } from "vitest";
import { codVerifier } from "./codVerifier";

describe("codVerifier", () => {
  it("always resolves unpaid, regardless of input", async () => {
    const result = await codVerifier.verify({ totalAmount: 1500 });
    expect(result).toEqual({ paymentStatus: "unpaid" });
  });
});
