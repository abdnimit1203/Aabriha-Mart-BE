import { PaymentVerifier } from "./types";

// Cash on Delivery — no online payment step at order time, so there's
// nothing to check; the courier collects payment on delivery.
export const codVerifier: PaymentVerifier = {
  async verify() {
    return { paymentStatus: "unpaid" };
  },
};
