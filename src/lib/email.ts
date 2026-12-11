import { Resend } from "resend";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import type { OrderDTO } from "@/types/store";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new Resend(apiKey);
}

function getFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    `${STORE_CONFIG.storeName} <onboarding@resend.dev>`
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderOrderItemsHtml(order: OrderDTO): string {
  return order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #ececec;font-size:14px;color:#1d1d1f;">
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="font-size:12px;color:#6e6e73;">${escapeHtml(
            item.selectedModel
          )} &times; ${item.quantity}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #ececec;text-align:right;font-size:14px;color:#1d1d1f;white-space:nowrap;">
          ${escapeHtml(formatPrice(item.lineTotal))}
        </td>
      </tr>`
    )
    .join("");
}

export async function sendOrderConfirmationEmail(
  order: OrderDTO,
  transactionId?: string
): Promise<void> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.info(
        `[Email skipped] RESEND_API_KEY not configured (Order ${order.orderNumber}).`
      );
      return;
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || STORE_CONFIG.domain;
    const trackUrl = `${siteUrl.replace(/\/+$/, "")}/track-order`;

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1d1d1f;background:#ffffff;">
        <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0071e3;margin:0 0 8px;">${escapeHtml(
          STORE_CONFIG.storeName
        )}</p>
        <h1 style="font-size:24px;font-weight:600;margin:0 0 12px;">Order Confirmed · ${escapeHtml(
          order.orderNumber
        )}</h1>
        <p style="font-size:14px;line-height:1.6;color:#6e6e73;margin:0 0 24px;">
          Thank you for shopping with ${escapeHtml(
            STORE_CONFIG.storeName
          )}, ${escapeHtml(
      order.customerName
    )}. Your payment has been confirmed and we are preparing your iPhone gear for dispatch.
        </p>

        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
          ${renderOrderItemsHtml(order)}
        </table>

        <div style="background:#f5f5f7;border-radius:12px;padding:16px;margin-bottom:24px;font-size:14px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="color:#6e6e73;">Subtotal</span>
            <span>${escapeHtml(formatPrice(order.subtotal))}</span>
          </div>
          ${
            order.discountAmount > 0
              ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#059669;">
            <span>Discount${order.discountCode ? ` (${escapeHtml(order.discountCode)})` : ""}</span>
            <span>-${escapeHtml(formatPrice(order.discountAmount))}</span>
          </div>`
              : ""
          }
          <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
            <span style="color:#6e6e73;">Shipping</span>
            <span>${
              order.shippingFee === 0
                ? "FREE"
                : escapeHtml(formatPrice(order.shippingFee))
            }</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-weight:600;border-top:1px solid #dcdce0;padding-top:8px;">
            <span>Total Paid (${escapeHtml(STORE_CONFIG.currency.code)})</span>
            <span>${escapeHtml(formatPrice(order.totalAmount))}</span>
          </div>
        </div>

        <p style="font-size:13px;color:#6e6e73;margin:0 0 6px;">
          <strong>PayPal Reference:</strong> ${escapeHtml(
            transactionId || order.paypalOrderId
          )}
        </p>
        <p style="font-size:13px;color:#6e6e73;margin:0 0 24px;">
          <strong>Shipping Address:</strong> ${escapeHtml(
            order.shippingAddress.line1
          )}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(
      order.shippingAddress.state
    )} ${escapeHtml(order.shippingAddress.postalCode ?? "")}, ${escapeHtml(
      order.shippingAddress.country
    )}
        </p>

        <a href="${escapeHtml(
          trackUrl
        )}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:13px;font-weight:500;">
          Track Your Order
        </a>

        <p style="font-size:12px;color:#86868b;margin-top:28px;">
          Questions? Reply to ${escapeHtml(STORE_CONFIG.supportEmail)}
        </p>
      </div>
    `;

    await resend.emails.send({
      from: getFromEmail(),
      to: order.customerEmail,
      subject: `${STORE_CONFIG.storeName} Order Confirmed (${order.orderNumber})`,
      html,
    });
  } catch (error) {
    console.error(
      `[Email error] Failed sending confirmation for ${order.orderNumber}:`,
      error
    );
  }
}

export async function sendShippingUpdateEmail(order: OrderDTO): Promise<void> {
  try {
    const resend = getResendClient();
    if (!resend) {
      console.info(
        `[Email skipped] RESEND_API_KEY not configured (Shipping update for ${order.orderNumber}).`
      );
      return;
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || STORE_CONFIG.domain;
    const trackUrl = `${siteUrl.replace(/\/+$/, "")}/track-order`;

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;color:#1d1d1f;background:#ffffff;">
        <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0071e3;margin:0 0 8px;">${escapeHtml(
          STORE_CONFIG.storeName
        )}</p>
        <h1 style="font-size:24px;font-weight:600;margin:0 0 12px;">Your Order Has Shipped · ${escapeHtml(
          order.orderNumber
        )}</h1>
        <p style="font-size:14px;line-height:1.6;color:#6e6e73;margin:0 0 20px;">
          Great news, ${escapeHtml(
            order.customerName
          )}! Your order is on its way to ${escapeHtml(
      order.shippingAddress.city
    )}, ${escapeHtml(order.shippingAddress.country)}.
        </p>

        ${
          order.trackingNumber
            ? `<div style="background:#f5f5f7;border-radius:12px;padding:16px;margin-bottom:20px;">
                <p style="margin:0;font-size:12px;color:#6e6e73;text-transform:uppercase;letter-spacing:0.06em;">Carrier Tracking Number</p>
                <p style="margin:6px 0 0;font-size:16px;font-weight:600;font-family:monospace;color:#1d1d1f;">${escapeHtml(
                  order.trackingNumber
                )}</p>
              </div>`
            : ""
        }

        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          ${renderOrderItemsHtml(order)}
        </table>

        <a href="${escapeHtml(
          trackUrl
        )}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:13px;font-weight:500;">
          View Order Status
        </a>

        <p style="font-size:12px;color:#86868b;margin-top:28px;">
          Estimated delivery: ${escapeHtml(
            STORE_CONFIG.shipping.estimatedDays
          )} · Support: ${escapeHtml(STORE_CONFIG.supportEmail)}
        </p>
      </div>
    `;

    await resend.emails.send({
      from: getFromEmail(),
      to: order.customerEmail,
      subject: `Your ${STORE_CONFIG.storeName} order ${order.orderNumber} has shipped`,
      html,
    });
  } catch (error) {
    console.error(
      `[Email error] Failed sending shipping update for ${order.orderNumber}:`,
      error
    );
  }
}
