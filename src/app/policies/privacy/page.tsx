import type { Metadata } from "next";
import { PolicyShell } from "@/components/PolicyShell";
import { STORE_CONFIG } from "@/config/store";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${STORE_CONFIG.storeName} collects, uses, and protects customer information.`,
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      subtitle={`How ${STORE_CONFIG.storeName} handles personal data, payment security, and order communications.`}
      activePath="/policies/privacy"
    >
      <section>
        <h2>1. Information We Collect</h2>
        <p>
          When you place an order or track a shipment on {STORE_CONFIG.storeName}, we collect only the information required to fulfill your iPhone accessory purchase:
        </p>
        <ul className="mt-2">
          <li>Full name, email address, and phone number for delivery notifications and order lookup.</li>
          <li>Shipping street address, city, state/province/emirate, postal code, and country.</li>
          <li>Order items, selected iPhone model compatibility, and PayPal transaction reference IDs.</li>
        </ul>
      </section>

      <section>
        <h2>2. Payment Processing &amp; Financial Data</h2>
        <p>
          All payments are processed securely through PayPal REST API v2 and PayPal Smart Checkout. {STORE_CONFIG.storeName} never stores, processes, or has access to your raw credit/debit card numbers or PayPal login credentials on our servers.
        </p>
      </section>

      <section>
        <h2>3. Local Storage &amp; Essential Cookies</h2>
        <p>
          We use browser <code className="font-mono text-apple-ink">localStorage</code> solely to preserve your shopping cart items across page refreshes, and strictly necessary HTTP-only session cookies for store administration and session security. We do not sell personal data to third parties or ad networks.
        </p>
      </section>

      <section>
        <h2>4. Transactional Emails</h2>
        <p>
          Your email address is used to send automated order confirmation receipts and shipping tracking updates. You may request deletion or export of your order contact records at any time by emailing{" "}
          <a href={`mailto:${STORE_CONFIG.supportEmail}`} className="text-apple-blue hover:underline">
            {STORE_CONFIG.supportEmail}
          </a>.
        </p>
      </section>
    </PolicyShell>
  );
}
