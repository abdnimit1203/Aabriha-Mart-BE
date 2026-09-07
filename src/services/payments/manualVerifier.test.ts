import { describe, it, expect } from "vitest";
import { HttpError } from "../../middleware/errorHandler";
import { manualVerifier } from "./manualVerifier";

describe("manualVerifier (bKash/Nagad)", () => {
  it("rejects a missing transaction ID", async () => {
    await expect(
      manualVerifier.verify({ senderNumber: "01700000000", totalAmount: 1500 })
    ).rejects.toThrow(HttpError);
  });

  it("rejects a blank sender number", async () => {
    await expect(
      manualVerifier.verify({ transactionId: "TXN123", senderNumber: "   ", totalAmount: 1500 })
    ).rejects.toThrow(HttpError);
  });

  it("rejects a missing sender number entirely", async () => {
    await expect(manualVerifier.verify({ transactionId: "TXN123", totalAmount: 1500 })).rejects.toThrow(
      HttpError
    );
  });

  it("accepts a complete submission, trimming the sender number", async () => {
    const result = await manualVerifier.verify({
      transactionId: "TXN123",
      senderNumber: "  01700000000  ",
      totalAmount: 1500,
    });
    expect(result).toEqual({
      paymentStatus: "pending_verification",
      paymentTransactionId: "TXN123",
      paymentSenderNumber: "01700000000",
    });
  });

  it("never returns paid — verification always stays pending for a human admin", async () => {
    const result = await manualVerifier.verify({
      transactionId: "TXN123",
      senderNumber: "01700000000",
      totalAmount: 1500,
    });
    expect(result.paymentStatus).toBe("pending_verification");
  });
});
