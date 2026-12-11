import { STORE_CONFIG } from "@/config/store";
import type { OrderItemSnapshot, ShippingAddress } from "@/types/store";

const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  us: "US",
  "united arab emirates": "AE",
  uae: "AE",
  "united kingdom": "GB",
  uk: "GB",
  "great britain": "GB",
  england: "GB",
  canada: "CA",
  australia: "AU",
  "new zealand": "NZ",
  "saudi arabia": "SA",
  ksa: "SA",
  qatar: "QA",
  kuwait: "KW",
  bahrain: "BH",
  oman: "OM",
  jordan: "JO",
  egypt: "EG",
  india: "IN",
  pakistan: "PK",
  singapore: "SG",
  malaysia: "MY",
  japan: "JP",
  "south korea": "KR",
  china: "CN",
  "hong kong": "HK",
  germany: "DE",
  france: "FR",
  italy: "IT",
  spain: "ES",
  netherlands: "NL",
  belgium: "BE",
  switzerland: "CH",
  austria: "AT",
  sweden: "SE",
  norway: "NO",
  denmark: "DK",
  finland: "FI",
  ireland: "IE",
  portugal: "PT",
  poland: "PL",
  greece: "GR",
  turkey: "TR",
  brazil: "BR",
  mexico: "MX",
  argentina: "AR",
  "south africa": "ZA",
  nigeria: "NG",
  philippines: "PH",
  indonesia: "ID",
  thailand: "TH",
  vietnam: "VN",
};

// Countries where PayPal Orders v2 accepts shipping.address without postal_code
const NO_POSTAL_CODE_COUNTRIES = new Set([
  "AE",
  "QA",
  "KW",
  "BH",
  "OM",
  "HK",
  "MO",
  "IE",
  "AW",
  "BS",
  "BZ",
  "BO",
  "CM",
  "DJ",
  "FJ",
  "GH",
  "GY",
  "JM",
  "KE",
  "PA",
  "RW",
  "SC",
  "TZ",
  "TT",
  "UG",
]);

export function toIsoCountryCode(country: string): string | null {
  const trimmed = country.trim();
  if (/^[A-Za-z]{2}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const normalized = trimmed.toLowerCase().replace(/\s+/g, " ");
  return COUNTRY_NAME_TO_ISO[normalized] ?? null;
}

export class PayPalApiError extends Error {
  status: number;
  issue: string | null;
  recoverable: boolean;

  constructor(params: {
    message: string;
    status: number;
    issue?: string | null;
    recoverable?: boolean;
  }) {
    super(params.message);
    this.name = "PayPalApiError";
    this.status = params.status;
    this.issue = params.issue ?? null;
    this.recoverable = Boolean(params.recoverable);
  }
}

function buildPayPalApiError(status: number, body: string, actionLabel: string): PayPalApiError {
  try {
    const parsed = JSON.parse(body) as {
      name?: string;
      message?: string;
      details?: Array<{ issue?: string; description?: string }>;
    };
    const firstDetail = parsed.details?.[0];
    const issue = firstDetail?.issue ?? parsed.name ?? null;

    if (issue === "INSTRUMENT_DECLINED") {
      return new PayPalApiError({
        status: 422,
        issue: "INSTRUMENT_DECLINED",
        recoverable: true,
        message:
          "Your card or payment method was declined by your bank or card issuer. Please try another card or select PayPal.",
      });
    }

    const detailMsg = firstDetail?.description || parsed.message || body;
    return new PayPalApiError({
      status,
      issue,
      recoverable: false,
      message: `${actionLabel} (${status}): ${detailMsg}`,
    });
  } catch {
    return new PayPalApiError({
      status,
      issue: null,
      recoverable: false,
      message: `${actionLabel} (${status}): ${body}`,
    });
  }
}

export function getPayPalApiBase(): string {
  const raw = process.env.PAYPAL_API_BASE?.trim();
  if (raw) {
    // Recover clean URL if pasted as a Markdown link like [https://...](https://...)
    const markdownMatch = raw.match(/\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/i);
    const extracted = markdownMatch ? markdownMatch[1] : raw;
    const cleaned = extracted
      .trim()
      .replace(/^["'<]+|["'>]+$/g, "")
      .replace(/\/+$/, "");
    if (/^https?:\/\//i.test(cleaned)) {
      return cleaned;
    }
  }
  return process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

function sanitizeEnvSecret(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
}

function getPayPalCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId =
    sanitizeEnvSecret(process.env.PAYPAL_CLIENT_ID) ||
    sanitizeEnvSecret(process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID);
  const clientSecret = sanitizeEnvSecret(process.env.PAYPAL_CLIENT_SECRET);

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
  const apiBase = getPayPalApiBase();

  const response = await fetch(`${apiBase}/v1/oauth2/token`, {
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
    if (response.status === 401 && !apiBase.includes("sandbox")) {
      try {
        const sandboxProbe = await fetch(
          "https://api-m.sandbox.paypal.com/v1/oauth2/token",
          {
            method: "POST",
            headers: {
              Authorization: `Basic ${credentials}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: "grant_type=client_credentials",
            cache: "no-store",
          }
        );
        if (sandboxProbe.ok) {
          throw new Error(
            "PayPal credentials belong to Sandbox, while PAYPAL_API_BASE is set to Live (https://api-m.paypal.com). Replace NEXT_PUBLIC_PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET with your Live credentials from developer.paypal.com."
          );
        }
      } catch (probeErr) {
        if (
          probeErr instanceof Error &&
          probeErr.message.includes("belong to Sandbox")
        ) {
          throw probeErr;
        }
      }
    }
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
  shippingAddress?: ShippingAddress;
  paymentMethod?: "card" | "paypal";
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

  const isoCountry = params.shippingAddress
    ? toIsoCountryCode(params.shippingAddress.country)
    : null;
  const cleanPostal = params.shippingAddress?.postalCode?.trim() ?? "";
  const canSendAddressWithoutPostal =
    Boolean(isoCountry) && NO_POSTAL_CODE_COUNTRIES.has(isoCountry!);

  const cleanNameParts =
    params.shippingAddress?.fullName.trim().split(/\s+/).filter(Boolean) ?? [];
  const givenName = cleanNameParts[0]?.slice(0, 140) || undefined;
  const surname =
    cleanNameParts.length > 1
      ? cleanNameParts.slice(1).join(" ").slice(0, 140)
      : undefined;

  const payerAddress =
    params.shippingAddress &&
    isoCountry &&
    (cleanPostal.length > 0 || canSendAddressWithoutPostal)
      ? {
          address_line_1: params.shippingAddress.line1.slice(0, 300),
          ...(params.shippingAddress.line2?.trim()
            ? {
                address_line_2: params.shippingAddress.line2
                  .trim()
                  .slice(0, 300),
              }
            : {}),
          admin_area_2: params.shippingAddress.city.slice(0, 120),
          admin_area_1: params.shippingAddress.state.slice(0, 300),
          ...(cleanPostal ? { postal_code: cleanPostal.slice(0, 60) } : {}),
          country_code: isoCountry,
        }
      : undefined;

  const payerPayload = params.shippingAddress
    ? {
        email_address: params.shippingAddress.email.trim(),
        ...(givenName
          ? {
              name: {
                given_name: givenName,
                ...(surname ? { surname } : {}),
              },
            }
          : {}),
        ...(payerAddress ? { address: payerAddress } : {}),
      }
    : undefined;

  const shippingPayload =
    params.shippingAddress && payerAddress
      ? {
          name: {
            full_name: params.shippingAddress.fullName.slice(0, 300),
          },
          address: payerAddress,
        }
      : undefined;

  const response = await fetch(`${getPayPalApiBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      ...(payerPayload ? { payer: payerPayload } : {}),
      application_context: {
        brand_name: STORE_CONFIG.storeName,
        landing_page:
          params.paymentMethod === "paypal" ? "LOGIN" : "BILLING",
        user_action: "PAY_NOW",
        shipping_preference: shippingPayload
          ? "SET_PROVIDED_ADDRESS"
          : "NO_SHIPPING",
      },
      purchase_units: [
        {
          reference_id: params.orderNumber,
          custom_id: params.orderNumber,
          description: `${STORE_CONFIG.storeName} Order ${params.orderNumber}`,
          ...(shippingPayload ? { shipping: shippingPayload } : {}),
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
    throw buildPayPalApiError(response.status, body, "PayPal create order failed");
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
    throw buildPayPalApiError(response.status, body, "PayPal capture order failed");
  }

  const data = (await response.json()) as {
    status: string;
    purchase_units?: Array<{
      payments?: {
        captures?: Array<{
          id?: string;
          status?: string;
          status_details?: { reason?: string };
        }>;
      };
    }>;
  };

  const firstCapture = data.purchase_units?.[0]?.payments?.captures?.[0];
  if (firstCapture?.status === "DECLINED") {
    throw new PayPalApiError({
      status: 422,
      issue: "INSTRUMENT_DECLINED",
      recoverable: true,
      message:
        "Your card or payment method was declined by your bank or card issuer. Please try another card or select PayPal.",
    });
  }

  const captureId = firstCapture?.id ?? orderID;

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
