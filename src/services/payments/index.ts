import { PaymentMethod } from "../../models/Order";
import { PaymentVerifier, PaymentVerificationInput, PaymentVerificationResult } from "./types";
import { codVerifier } from "./codVerifier";
import { manualVerifier } from "./manualVerifier";
import { stripeVerifier } from "./stripeVerifier";

const VERIFIERS: Record<PaymentMethod, PaymentVerifier> = {
  cod: codVerifier,
  bkash: manualVerifier,
  nagad: manualVerifier,
  stripe: stripeVerifier,
};

export function verifyPayment(
  paymentMethod: PaymentMethod,
  input: PaymentVerificationInput
): Promise<PaymentVerificationResult> {
  return VERIFIERS[paymentMethod].verify(input);
}

export type { PaymentVerificationInput, PaymentVerificationResult };
