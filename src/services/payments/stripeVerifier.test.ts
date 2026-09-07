import { describe, it, expect, vi, beforeEach } from "vitest";
import { HttpError } from "../../middleware/errorHandler";

const retrieve = vi.fn();
// Hoisted by Vitest above the imports below, so stripeVerifier picks up
// this mocked `stripe` export instead of constructing a real Stripe client.
vi.mock("../../config/stripe", () => ({
  stripe: { paymentIntents: { retrieve: (...args: unknown[]) => retrieve(...args) } },
}));

import { stripeVerifier } from "./stripeVerifier";

describe("stripeVerifier", () => {
  beforeEach(() => {
    retrieve.mockReset();
  });

  it("rejects a missing payment intent ID without calling Stripe", async () => {
    await expect(stripeVerifier.verify({ totalAmount: 1500 })).rejects.toThrow(HttpError);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it("rejects an intent that hasn't succeeded", async () => {
    retrieve.mockResolvedValue({ status: "requires_payment_method", amount: 150000 });
    await expect(
      stripeVerifier.verify({ paymentIntentId: "pi_1", totalAmount: 1500 })
    ).rejects.toThrow(HttpError);
  });

  it("rejects an amount mismatch — never trusts the client's claimed total", async () => {
    retrieve.mockResolvedValue({ status: "succeeded", amount: 99900 });
    await expect(
      stripeVerifier.verify({ paymentIntentId: "pi_1", totalAmount: 1500 })
    ).rejects.toThrow(HttpError);
  });

  it("accepts a succeeded intent whose amount matches the order total", async () => {
    retrieve.mockResolvedValue({ status: "succeeded", amount: 150000 });
    const result = await stripeVerifier.verify({ paymentIntentId: "pi_1", totalAmount: 1500 });
    expect(result).toEqual({ paymentStatus: "paid", stripePaymentIntentId: "pi_1" });
  });

  it("re-fetches the PaymentIntent from Stripe rather than trusting the client", async () => {
    retrieve.mockResolvedValue({ status: "succeeded", amount: 150000 });
    await stripeVerifier.verify({ paymentIntentId: "pi_1", totalAmount: 1500 });
    expect(retrieve).toHaveBeenCalledWith("pi_1");
  });
});
