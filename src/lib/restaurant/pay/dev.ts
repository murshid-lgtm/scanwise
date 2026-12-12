import "server-only";
import type { PayProvider } from "./index";
import { appUrl } from "@/lib/codes";

/** A pretend hosted payment page for development and demos. Never available in production unless explicitly allowed. */
export const devProvider: PayProvider = {
  id: "dev",
  label: "Test payments (no real money)",
  configured: () => process.env.NODE_ENV !== "production" || process.env.ALLOW_TEST_PAYMENTS === "true",
  async createCheckout({ payment }) {
    return { url: `${appUrl()}/pay/test/${payment.id}`, ref: `test_${payment.id}` };
  },
  async parseWebhook() {
    return null;
  },
};
