import { stripe } from "../../config/stripe";
import { HttpError } from "../../middleware/errorHandler";
import { PaymentVerifier } from "./types";

// Card payments — verified server-side. Never trust the client's claim that
// payment succeeded: re-fetch the PaymentIntent from Stripe and check both
// its status and amount against the computed order total, so a tampered
// request can't create a "paid" order for less than it owes.
export const stripeVerifier: PaymentVerifier = {
  async verify({ paymentIntentId, totalAmount }) {
    if (!paymentIntentId) {
      throw new HttpError(400, "Missing payment confirmation.");
    }
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== "succeeded") {
      throw new HttpError(402, "Payment has not been completed.");
    }
    if (intent.amount !== Math.round(totalAmount * 100)) {
      throw new HttpError(409, "Payment amount does not match the current order total.");
    }
    return { paymentStatus: "paid", stripePaymentIntentId: paymentIntentId };
  },
};
