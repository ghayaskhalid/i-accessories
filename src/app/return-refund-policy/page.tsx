import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "Return & Refund Policy",
  description: `Return eligibility, ${STORE_CONFIG.returnWindowDays}-day return window, exchanges, and USD refund timelines at ${STORE_CONFIG.storeName}.`,
};

export default function ReturnRefundPolicyPage() {
  return (
    <PolicyShell
      title="Return & Refund Policy"
      subtitle={`Transparent ${STORE_CONFIG.returnWindowDays}-day return eligibility, fast exchanges, and USD PayPal refund timelines.`}
      activePath="/return-refund-policy"
    >
      <section>
        <h2>1. {STORE_CONFIG.returnWindowDays}-Day Return Window &amp; Eligibility</h2>
        <p>
          You may request a return or exchange within{" "}
          <strong>{STORE_CONFIG.returnWindowDays} calendar days</strong> of receiving your order. To qualify for a full refund:
        </p>
        <ul className="mt-2">
          <li>
            <strong>Unopened / Change-of-Mind Items:</strong> Must be unused, uninstalled, and in original retail packaging with all included accessories, cables, manuals, and alignment trays intact.
          </li>
          <li>
            <strong>Defective or Damaged-on-Arrival Items:</strong> Eligible for immediate free replacement or full refund. Email photo evidence and your order number within 7 days of delivery.
          </li>
          <li>
            <strong>Screen Protectors Exception:</strong> Applied tempered glass shields or peeled adhesive films cannot be returned once opened/installed unless defective upon arrival.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Easy Exchange Steps (Wrong Model or Size)</h2>
        <p>
          Ordered the wrong iPhone, iPad, or Mac accessory size? We make exchanges simple:
        </p>
        <ul className="mt-2">
          <li>
            Email{" "}
            <a
              href={`mailto:${STORE_CONFIG.supportEmail}`}
              className="text-apple-blue hover:underline"
            >
              {STORE_CONFIG.supportEmail}
            </a>{" "}
            with your order number (e.g., <code className="font-mono text-apple-ink">ORD-1001</code>) and the SKU of the item you wish to exchange.
          </li>
          <li>
            Once our team confirms eligibility, ship the unopened item back using the provided return instructions.
          </li>
          <li>
            Your replacement accessory dispatches within 1–2 business days of return receipt (or immediately for verified carrier-damaged shipments).
          </li>
        </ul>
      </section>

      <section>
        <h2>3. USD Refund Timelines (PayPal &amp; Cards)</h2>
        <p>
          All refunds are calculated and issued strictly in{" "}
          <strong>United States Dollars ({STORE_CONFIG.currency.code} / {STORE_CONFIG.currency.symbol})</strong>{" "}
          back to your original PayPal account or funding card:
        </p>
        <ul className="mt-2">
          <li>
            <strong>Inspection:</strong> Returns are inspected within 1–2 business days of warehouse arrival.
          </li>
          <li>
            <strong>PayPal Balance Refunds:</strong> Typically appear in your PayPal balance within <strong>24–48 hours</strong> of refund approval.
          </li>
          <li>
            <strong>Debit / Credit Card Refunds via PayPal:</strong> Take <strong>3–5 business days</strong> to post depending on your card-issuing bank.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Need Order Status First?</h2>
        <p>
          Check live fulfillment status or locate your order number anytime on our{" "}
          <Link href="/track-order" className="text-apple-blue hover:underline">
            Track Order
          </Link>{" "}
          page.
        </p>
      </section>
    </PolicyShell>
  );
}
