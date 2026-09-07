import { PaymentStatus } from "../../models/Order";

export interface PaymentVerificationInput {
  transactionId?: string; // bKash/Nagad manual reference
  senderNumber?: string; // bKash/Nagad number the customer paid from
  paymentIntentId?: string; // Stripe
  totalAmount: number; // pricing.total — what the order should actually cost
}

export interface PaymentVerificationResult {
  paymentStatus: PaymentStatus;
  paymentTransactionId?: string;
  paymentSenderNumber?: string;
  stripePaymentIntentId?: string;
}

// One adapter per payment method — cod/bkash/nagad/stripe each have a
// genuinely different verification story (nothing to check, a human-review
// trail, a live third-party re-check), so each gets its own file instead of
// one function branching on a string.
export interface PaymentVerifier {
  verify(input: PaymentVerificationInput): Promise<PaymentVerificationResult>;
}
