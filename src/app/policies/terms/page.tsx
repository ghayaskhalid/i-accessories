import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { formatPrice, STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms and conditions governing purchases on ${STORE_CONFIG.storeName}.`,
};

export default function TermsOfServicePage() {
  return (
    <PolicyShell
      title="Terms of Service"
      subtitle={`Terms governing orders, pricing, compatibility, and warranties on ${STORE_CONFIG.storeName}.`}
      activePath="/policies/terms"
    >
      <section>
        <h2>1. Storefront &amp; Currency</h2>
        <p>
          By placing an order through {STORE_CONFIG.storeName} ({STORE_CONFIG.domain}), you agree to these Terms of Service. All product prices, shipping fees, and order totals are listed and settled in United States Dollars ({STORE_CONFIG.currency.code} / {STORE_CONFIG.currency.symbol}).
        </p>
      </section>

      <section>
        <h2>2. Product Compatibility &amp; Pricing Integrity</h2>
        <p>
          Every accessory lists its verified compatible iPhone models. Customers are responsible for selecting the matching iPhone model prior to checkout. Final order totals—including subtotal and shipping ({formatPrice(STORE_CONFIG.shipping.standardFee)} flat rate, or free over {formatPrice(STORE_CONFIG.shipping.freeShippingThreshold)})—are recalculated and verified on our server prior to PayPal capture.
        </p>
      </section>

      <section>
        <h2>3. Order Acceptance &amp; Cancellations</h2>
        <p>
          Inventory is reserved upon PayPal payment capture. We reserve the right to cancel and refund any order affected by unexpected stock discrepancies, suspected fraud, or undeliverable address details.
        </p>
      </section>

      <section>
        <h2>4. Hardware Warranty</h2>
        <p>
          All {STORE_CONFIG.storeName} cases, tempered glass shields, Qi2 chargers, and cables carry a {STORE_CONFIG.warrantyYears}-year limited hardware warranty covering manufacturing defects, MagSafe magnet retention, and premature material wear under normal use. Contact{" "}
          <a href={`mailto:${STORE_CONFIG.supportEmail}`} className="text-apple-blue hover:underline">
            {STORE_CONFIG.supportEmail}
          </a>{" "}
          with your order number to initiate a warranty claim.
        </p>
      </section>
    </PolicyShell>
  );
}
