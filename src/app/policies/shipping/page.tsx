import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { formatPrice, STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: `Shipping rates, dispatch timelines, and tracking information for ${STORE_CONFIG.storeName}.`,
};

export default function ShippingPolicyPage() {
  return (
    <PolicyShell
      title="Shipping Policy"
      subtitle="Transparent flat-rate shipping, free shipping thresholds, and tracked delivery timelines."
      activePath="/policies/shipping"
    >
      <section>
        <h2>1. Shipping Rates</h2>
        <ul>
          <li>
            <strong>Orders {formatPrice(STORE_CONFIG.shipping.freeShippingThreshold)} or more:</strong>{" "}
            <strong>FREE</strong> tracked express shipping.
          </li>
          <li>
            <strong>Orders under {formatPrice(STORE_CONFIG.shipping.freeShippingThreshold)}:</strong>{" "}
            Flat rate of <strong>{formatPrice(STORE_CONFIG.shipping.standardFee)}</strong>.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Processing &amp; Delivery Timeframes</h2>
        <p>
          Orders paid via PayPal are processed within 1 business day (excluding weekends and public holidays). Estimated transit time is{" "}
          <strong>{STORE_CONFIG.shipping.estimatedDays}</strong> depending on destination region.
        </p>
      </section>

      <section>
        <h2>3. Order &amp; Carrier Tracking</h2>
        <p>
          Once your order status moves to <code className="font-mono text-apple-ink">SHIPPED</code>, you will receive an automated shipping confirmation email containing your carrier tracking number. You can also check live status anytime on our{" "}
          <a href="/track-order" className="text-apple-blue hover:underline">
            Track Order
          </a>{" "}
          page using your order number (e.g., <code className="font-mono text-apple-ink">ORD-1001</code>) and checkout email.
        </p>
      </section>

      <section>
        <h2>4. Address Accuracy</h2>
        <p>
          Please ensure your street address, apartment/unit, postal code, and phone number are accurate at checkout. If you notice an error immediately after ordering, contact{" "}
          <a href={`mailto:${STORE_CONFIG.supportEmail}`} className="text-apple-blue hover:underline">
            {STORE_CONFIG.supportEmail}
          </a>{" "}
          before dispatch.
        </p>
      </section>
    </PolicyShell>
  );
}
