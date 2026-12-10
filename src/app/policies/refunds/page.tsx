import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "Refund & Return Policy",
  description: `${STORE_CONFIG.returnWindowDays}-day return and PayPal refund guidelines for ${STORE_CONFIG.storeName}.`,
};

export default function RefundsPolicyPage() {
  return (
    <PolicyShell
      title="Refund & Return Policy"
      subtitle={`Hassle-free ${STORE_CONFIG.returnWindowDays}-day returns and transparent PayPal refunds.`}
      activePath="/policies/refunds"
    >
      <section>
        <h2>1. {STORE_CONFIG.returnWindowDays}-Day Return Window</h2>
        <p>
          If your iPhone accessory isn&apos;t the right fit or doesn&apos;t meet expectations, you may request a return within{" "}
          <strong>{STORE_CONFIG.returnWindowDays} days</strong> of delivery. Returned items must be unused, undamaged, and in original packaging with all included trays, straps, or cables.
        </p>
      </section>

      <section>
        <h2>2. Damaged, Defective, or Wrong Model Items</h2>
        <p>
          If an accessory arrives damaged, defective, or mismatched from your order confirmation, email{" "}
          <a href={`mailto:${STORE_CONFIG.supportEmail}`} className="text-apple-blue hover:underline">
            {STORE_CONFIG.supportEmail}
          </a>{" "}
          with your order number (e.g., <code className="font-mono text-apple-ink">ORD-1001</code>) and a photo of the item. We will issue a prepaid replacement or full refund promptly.
        </p>
      </section>

      <section>
        <h2>3. PayPal Refund Processing</h2>
        <p>
          Approved refunds are issued back to your original PayPal account or debit/credit card within <strong>3–5 business days</strong> after inspection. PayPal card refunds may take an additional 2–5 business days to appear on your bank statement depending on your card issuer.
        </p>
      </section>

      <section>
        <h2>4. Non-Returnable Exceptions</h2>
        <p>
          Applied or peeled tempered glass screen protectors cannot be returned for change-of-mind once the adhesive backing has been removed, unless defective upon arrival.
        </p>
      </section>
    </PolicyShell>
  );
}
