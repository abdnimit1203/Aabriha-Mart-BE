import { HttpError } from "../../middleware/errorHandler";
import { PaymentVerifier } from "./types";

// bKash and Nagad — the customer pays externally and submits a transaction
// ID plus the number they paid from; there's no programmatic API
// integration with either provider, so this only ever produces
// "pending_verification" for a human admin to review, never "paid" itself.
export const manualVerifier: PaymentVerifier = {
  async verify({ transactionId, senderNumber }) {
    if (!transactionId) {
      throw new HttpError(400, "Enter the transaction ID from your payment.");
    }
    if (!senderNumber?.trim()) {
      throw new HttpError(400, "Enter the number you sent the payment from.");
    }
    return {
      paymentStatus: "pending_verification",
      paymentTransactionId: transactionId,
      paymentSenderNumber: senderNumber.trim(),
    };
  },
};
