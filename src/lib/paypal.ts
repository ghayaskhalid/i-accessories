import { STORE_CONFIG } from "@/config/store";
import type { OrderItemSnapshot } from "@/types/store";

export function getPayPalApiBase(): string {
  const configured = process.env.PAYPAL_API_BASE?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

function getPayPalCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId =
    process.env.PAYPAL_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim() ||
    "";
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim() || "";

  if (!clientId || !clientSecret) {
    return null;
  }
  return { clientId, clientSecret };
}

export function isPayPalConfigured(): boolean {
  return getPayPalCredentials() !== null;
}

export async function getPayPalAccessToken(): Promise<string> {
  const creds = getPayPalCredentials();
  if (!creds) {
    throw new Error("PayPal credentials are not configured");
  }

  const credentials = Buffer.from(
    `${creds.clientId}:${creds.clientSecret}`
  ).toString("base64");

  const response = await fetch(`${getPayPalApiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`PayPal auth failed (${response.status}): ${body}`);
  }

  const data = (await response.json()) as { access_token: string };
  return data.access_token;
}

export async function createPayPalOrder(params: {
  orderNumber: string;
  subtotal: number;
  discountAmount?: number;
  shippingFee: number;
  totalAmount: number;
  items: OrderItemSnapshot[];
}): Promise<{ id: string; mode: "paypal" | "demo" }> {
  if (!isPayPalConfigured()) {
    const suffix = Math.random().toString(36).slice(2, 10).toUpperCase();
    return {
      id: `DEMO-PP-${params.orderNumber}-${suffix}`,
      mode: "demo",
    };
  }

  const accessToken = await getPayPalAccessToken();
  const currency = STORE_CONFIG.currency.code;
  const discountAmount = params.discountAmount ?? 0;

  const breakdown: Record<string, { currency_code: string; value: string }> = {
    item_total: {
      currency_code: currency,
      value: params.subtotal.toFixed(2),
    },
    shipping: {
      currency_code: currency,
      value: params.shippingFee.toFixed(2),
    },
  };

  if (discountAmount > 0) {
    breakdown.discount = {
      currency_code: currency,
      value: discountAmount.toFixed(2),
    };
  }

  const response = await fetch(`${getPayPalApiBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.orderNumber,
          custom_id: params.orderNumber,
          description: `${STORE_CONFIG.storeName} Order ${params.orderNumber}`,
          amount: {
            currency_code: currency,
            value: params.totalAmount.toFixed(2),
            breakdown,
          },
          items: params.items.map((item) => ({
            name: `${item.name} (${item.selectedModel})`.slice(0, 127),
            quantity: String(item.quantity),
            unit_amount: {
              currency_code: currency,
              value: item.unitPrice.toFixed(2),
            },
            category: "PHYSICAL_GOODS",
          })),
        },
      ],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`PayPal create order failed (${response.status}): ${body}`);
  }

  const data = (await response.json()) as { id: string };
  return { id: data.id, mode: "paypal" };
}

export async function capturePayPalOrder(orderID: string): Promise<{
  status: string;
  transactionId: string;
  mode: "paypal" | "demo";
}> {
  if (!isPayPalConfigured() || orderID.startsWith("DEMO-PP-")) {
    return {
      status: "COMPLETED",
      transactionId: `DEMO-TX-${orderID.slice(-8)}`,
      mode: "demo",
    };
  }

  const accessToken = await getPayPalAccessToken();
  const response = await fetch(
    `${getPayPalApiBase()}/v2/checkout/orders/${encodeURIComponent(
      orderID
    )}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `PayPal capture order failed (${response.status}): ${body}`
    );
  }

  const data = (await response.json()) as {
    status: string;
    purchase_units?: Array<{
      payments?: {
        captures?: Array<{ id?: string; status?: string }>;
      };
    }>;
  };

  const captureId =
    data.purchase_units?.[0]?.payments?.captures?.[0]?.id ?? orderID;

  return {
    status: data.status,
    transactionId: captureId,
    mode: "paypal",
  };
}

export async function verifyPayPalWebhookSignature(params: {
  headers: Headers;
  webhookEvent: unknown;
}): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID?.trim();
  if (!webhookId) {
    // Optional verification: if PAYPAL_WEBHOOK_ID is unset, skip cryptographic check
    return true;
  }

  if (!isPayPalConfigured()) {
    return false;
  }

  const transmissionId = params.headers.get("paypal-transmission-id");
  const transmissionTime = params.headers.get("paypal-transmission-time");
  const certUrl = params.headers.get("paypal-cert-url");
  const authAlgo = params.headers.get("paypal-auth-algo");
  const transmissionSig = params.headers.get("paypal-transmission-sig");

  if (
    !transmissionId ||
    !transmissionTime ||
    !certUrl ||
    !authAlgo ||
    !transmissionSig
  ) {
    return false;
  }

  const accessToken = await getPayPalAccessToken();
  const response = await fetch(
    `${getPayPalApiBase()}/v1/notifications/verify-webhook-signature`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: authAlgo,
        cert_url: certUrl,
        transmission_id: transmissionId,
        transmission_sig: transmissionSig,
        transmission_time: transmissionTime,
        webhook_id: webhookId,
        webhook_event: params.webhookEvent,
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    return false;
  }

  const result = (await response.json()) as { verification_status?: string };
  return result.verification_status === "SUCCESS";
}
