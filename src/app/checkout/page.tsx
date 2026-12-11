"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FUNDING,
  PayPalButtons,
  PayPalScriptProvider,
} from "@paypal/react-paypal-js";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ProductImage } from "@/components/ProductImage";
import { formatPrice, STORE_CONFIG } from "@/config/store";
import { shippingAddressSchema } from "@/lib/validators";

type ShippingFormState = {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

type RequiredShippingKey = Exclude<
  keyof ShippingFormState,
  "line2" | "postalCode"
>;
type FieldErrors = Partial<Record<keyof ShippingFormState, string>>;
type PaymentMethodMode = "card" | "paypal";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    isHydrated,
    subtotal,
    appliedDiscount,
    discountAmount,
    promoError,
    applyingPromo,
    shippingFee,
    total,
    clearCart,
    applyPromoCode,
    removePromoCode,
  } = useCart();

  const completedOrderRef = useRef(false);
  const latestShippingRef = useRef<ReturnType<typeof shippingAddressSchema.parse> | null>(null);
  const latestItemsRef = useRef(items);
  const latestDiscountCodeRef = useRef<string | null>(null);
  const latestPaymentMethodRef = useRef<PaymentMethodMode>("card");
  const [promoInput, setPromoInput] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodMode>("card");

  const [form, setForm] = useState<ShippingFormState>({
    fullName: "",
    email: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "United States",
  });

  const [touched, setTouched] = useState<
    Partial<Record<keyof ShippingFormState, boolean>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const paypalClientId = (process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim();

  // Redirect to "/" if cart is empty after localStorage hydration
  useEffect(() => {
    if (isHydrated && items.length === 0 && !completedOrderRef.current) {
      router.replace("/");
    }
  }, [isHydrated, items.length, router]);

  // Real-time Zod validation
  const validation = useMemo(() => {
    const result = shippingAddressSchema.safeParse(form);
    if (result.success) {
      return {
        isValid: true,
        data: result.data,
        errors: {} as FieldErrors,
      };
    }
    const flattened = result.error.flatten().fieldErrors;
    const errors: FieldErrors = {};
    for (const [k, msgs] of Object.entries(flattened)) {
      if (msgs && msgs[0]) {
        errors[k as keyof ShippingFormState] = msgs[0];
      }
    }
    return {
      isValid: false,
      data: null,
      errors,
    };
  }, [form]);

  latestShippingRef.current = validation.data;
  latestItemsRef.current = items;
  latestDiscountCodeRef.current =
    discountAmount > 0 && appliedDiscount ? appliedDiscount.code : null;
  latestPaymentMethodRef.current = paymentMethod;

  async function handleApplyPromo(e: FormEvent) {
    e.preventDefault();
    const ok = await applyPromoCode(promoInput);
    if (ok) {
      setPromoInput("");
    }
  }

  function updateField(key: keyof ShippingFormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  function handleBlur(key: keyof ShippingFormState) {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  function markAllTouched() {
    const allKeys: RequiredShippingKey[] = [
      "fullName",
      "email",
      "phone",
      "line1",
      "city",
      "state",
      "country",
    ];
    const nextTouched: Partial<Record<keyof ShippingFormState, boolean>> = {};
    for (const k of allKeys) {
      nextTouched[k] = true;
    }
    setTouched(nextTouched);
  }

  async function createServerPayPalOrder(): Promise<string> {
    const shippingData = latestShippingRef.current;
    const currentItems = latestItemsRef.current;
    if (!shippingData) {
      markAllTouched();
      throw new Error("Please complete all required shipping details.");
    }

    setServerError(null);
    setStatusMessage("Validating stock and creating PayPal order...");

    const res = await fetch("/api/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shippingAddress: shippingData,
        discountCode: latestDiscountCodeRef.current,
        paymentMethod: latestPaymentMethodRef.current,
        items: currentItems.map((item) => ({
          productId: item.productId,
          selectedModel: item.selectedModel,
          quantity: item.quantity,
        })),
      }),
    });

    const json = (await res.json()) as {
      error?: string;
      orderID?: string;
    };

    if (!res.ok || !json.orderID) {
      throw new Error(json.error ?? "Failed to initialize PayPal order");
    }

    return json.orderID;
  }

  async function captureServerPayPalOrder(orderID: string) {
    setStatusMessage("Capturing PayPal payment and reserving inventory...");

    const res = await fetch("/api/paypal/capture-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderID }),
    });

    const json = (await res.json()) as {
      error?: string;
      internalOrderId?: string;
      transactionId?: string;
    };

    if (!res.ok || !json.internalOrderId) {
      throw new Error(json.error ?? "Failed to capture PayPal payment");
    }

    completedOrderRef.current = true;
    clearCart();

    const txQuery = json.transactionId
      ? `?tx=${encodeURIComponent(json.transactionId)}`
      : "";
    router.push(`/order-confirmation/${json.internalOrderId}${txQuery}`);
  }

  async function handleDemoPayPalCheckout() {
    setServerError(null);
    markAllTouched();
    if (!validation.isValid) return;

    setSubmitting(true);
    try {
      const orderID = await createServerPayPalOrder();
      await captureServerPayPalOrder(orderID);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Unable to complete checkout"
      );
      setStatusMessage(null);
    } finally {
      setSubmitting(false);
    }
  }

  if (!isHydrated || (items.length === 0 && !completedOrderRef.current)) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <p className="text-sm text-apple-secondary">Preparing checkout...</p>
      </div>
    );
  }

  function inputClass(key: keyof ShippingFormState): string {
    const hasError = Boolean(touched[key] && validation.errors[key]);
    return `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-apple-ink placeholder:text-apple-muted outline-none transition ${
      hasError
        ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:bg-white"
        : "border-black/10 bg-apple-surface focus:border-apple-blue focus:bg-white"
    }`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/#catalog"
        className="inline-flex items-center gap-2 text-xs font-medium text-apple-secondary hover:text-apple-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Store
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Left Column: Real-Time Zod-Validated Shipping Details Form */}
        <section className="rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] pb-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
                Step 1 · Delivery Information
              </p>
              <h1 className="mt-1 text-2xl font-semibold text-apple-ink">
                Shipping Details
              </h1>
            </div>

            {validation.isValid ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ready for Payment
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-apple-surface px-3 py-1 text-xs font-medium text-apple-secondary">
                <Lock className="h-3.5 w-3.5" />
                Required before PayPal
              </span>
            )}
          </div>

          {serverError && (
            <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="checkout-fullName"
                className="block text-xs font-medium text-apple-ink"
              >
                Full Name *
              </label>
              <input
                id="checkout-fullName"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                onBlur={() => handleBlur("fullName")}
                placeholder="Alex Rivera"
                className={inputClass("fullName")}
              />
              {touched.fullName && validation.errors.fullName && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-email"
                className="block text-xs font-medium text-apple-ink"
              >
                Email Address *
              </label>
              <input
                id="checkout-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                onBlur={() => handleBlur("email")}
                placeholder="alex@example.com"
                className={inputClass("email")}
              />
              {touched.email && validation.errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block text-xs font-medium text-apple-ink"
              >
                Phone Number *
              </label>
              <input
                id="checkout-phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                onBlur={() => handleBlur("phone")}
                placeholder="+1 (415) 555-0192"
                className={inputClass("phone")}
              />
              {touched.phone && validation.errors.phone && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.phone}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="checkout-line1"
                className="block text-xs font-medium text-apple-ink"
              >
                Street Address *
              </label>
              <input
                id="checkout-line1"
                type="text"
                autoComplete="address-line1"
                value={form.line1}
                onChange={(e) => updateField("line1", e.target.value)}
                onBlur={() => handleBlur("line1")}
                placeholder="742 Evergreen Terrace"
                className={inputClass("line1")}
              />
              {touched.line1 && validation.errors.line1 && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.line1}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="checkout-line2"
                className="block text-xs font-medium text-apple-ink"
              >
                Apartment, Suite, Unit (Optional)
              </label>
              <input
                id="checkout-line2"
                type="text"
                autoComplete="address-line2"
                value={form.line2}
                onChange={(e) => updateField("line2", e.target.value)}
                onBlur={() => handleBlur("line2")}
                placeholder="Apt 4B"
                className={inputClass("line2")}
              />
            </div>

            <div>
              <label
                htmlFor="checkout-city"
                className="block text-xs font-medium text-apple-ink"
              >
                City *
              </label>
              <input
                id="checkout-city"
                type="text"
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                onBlur={() => handleBlur("city")}
                placeholder="San Francisco"
                className={inputClass("city")}
              />
              {touched.city && validation.errors.city && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.city}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-state"
                className="block text-xs font-medium text-apple-ink"
              >
                State / Province / Emirate *
              </label>
              <input
                id="checkout-state"
                type="text"
                autoComplete="address-level1"
                value={form.state}
                onChange={(e) => updateField("state", e.target.value)}
                onBlur={() => handleBlur("state")}
                placeholder="CA / Dubai / Ontario"
                className={inputClass("state")}
              />
              {touched.state && validation.errors.state && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.state}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-postalCode"
                className="block text-xs font-medium text-apple-ink"
              >
                Postal Code / P.O. Box (Optional)
              </label>
              <input
                id="checkout-postalCode"
                type="text"
                autoComplete="postal-code"
                value={form.postalCode}
                onChange={(e) => updateField("postalCode", e.target.value)}
                onBlur={() => handleBlur("postalCode")}
                placeholder="Optional (leave blank if not applicable)"
                className={inputClass("postalCode")}
              />
              {touched.postalCode && validation.errors.postalCode && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.postalCode}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-country"
                className="block text-xs font-medium text-apple-ink"
              >
                Country *
              </label>
              <input
                id="checkout-country"
                type="text"
                autoComplete="country-name"
                value={form.country}
                onChange={(e) => updateField("country", e.target.value)}
                onBlur={() => handleBlur("country")}
                placeholder="United States"
                className={inputClass("country")}
              />
              {touched.country && validation.errors.country && (
                <p className="mt-1 text-xs text-rose-600">
                  {validation.errors.country}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Right Column: Order Summary + PayPal Smart Buttons */}
        <aside className="lg:col-span-5">
          <div className="rounded-3xl border border-black/[0.08] bg-apple-surface p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-apple-ink">
              Order Summary
            </h2>

            <ul className="mt-5 space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.selectedModel}`}
                  className="flex items-center gap-4"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-black/[0.08] bg-white">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      category={item.category}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-apple-ink">
                      {item.name}
                    </p>
                    <p className="text-xs text-apple-secondary">
                      {item.selectedModel} · Qty {item.quantity} ×{" "}
                      {formatPrice(item.price)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-apple-ink">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Promo Code Box */}
            <div className="mt-6 border-t border-black/[0.08] pt-5">
              {!appliedDiscount ? (
                <form onSubmit={handleApplyPromo}>
                  <label className="block text-xs font-medium text-apple-ink">
                    Discount / Promo Code
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="WELCOME10"
                        className="w-full rounded-full border border-black/10 bg-white py-2 pl-8 pr-3 font-mono text-xs uppercase text-apple-ink placeholder:text-apple-muted outline-none focus:border-apple-blue"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={applyingPromo}
                      className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-medium text-apple-ink transition hover:bg-apple-subtle disabled:opacity-50"
                    >
                      {applyingPromo ? "..." : "Apply"}
                    </button>
                  </div>
                  {promoError && (
                    <p className="mt-1.5 text-xs text-rose-600">{promoError}</p>
                  )}
                </form>
              ) : (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-medium text-emerald-800">
                    <Tag className="h-3.5 w-3.5" />
                    <span className="font-mono font-semibold">
                      {appliedDiscount.code}
                    </span>
                    <span>
                      (
                      {appliedDiscount.type === "PERCENT"
                        ? `${appliedDiscount.value}% off`
                        : `${formatPrice(appliedDiscount.value)} off`}
                      )
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removePromoCode}
                    className="font-medium text-emerald-700 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-black/[0.08] pt-5 text-sm">
              <div className="flex justify-between text-apple-secondary">
                <span>Subtotal</span>
                <span className="font-medium text-apple-ink">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount
                    {appliedDiscount ? ` (${appliedDiscount.code})` : ""}
                  </span>
                  <span className="font-semibold">
                    -{formatPrice(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-apple-secondary">
                <span>Shipping</span>
                <span className="font-medium text-emerald-700">
                  {shippingFee === 0 ? "FREE ($0.00)" : formatPrice(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-black/[0.08] pt-3 text-base font-semibold text-apple-ink">
                <span>Total ({STORE_CONFIG.currency.code})</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {/* Payment Method Selector + PayPal / Card Buttons */}
            <div className="mt-6 border-t border-black/[0.08] pt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-apple-ink">
                  Step 2 · Payment Method
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-apple-secondary">
                  <CreditCard className="h-3.5 w-3.5 text-apple-blue" />
                  Card &amp; PayPal
                </span>
              </div>

              {/* Customer Payment Mode Selector */}
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("card");
                    setServerError(null);
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                    paymentMethod === "card"
                      ? "border-apple-ink bg-white ring-1 ring-apple-ink"
                      : "border-black/10 bg-white/70 hover:border-black/25"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-apple-ink">
                    <CreditCard className="h-3.5 w-3.5 text-apple-blue" />
                    Debit / Credit Card
                  </span>
                  <span className="mt-0.5 text-[10px] text-apple-secondary">
                    Visa, Mastercard, Amex
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("paypal");
                    setServerError(null);
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                    paymentMethod === "paypal"
                      ? "border-[#0070BA] bg-white ring-1 ring-[#0070BA]"
                      : "border-black/10 bg-white/70 hover:border-black/25"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-apple-ink">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0070BA]" />
                    PayPal
                  </span>
                  <span className="mt-0.5 text-[10px] text-apple-secondary">
                    PayPal wallet &amp; balance
                  </span>
                </button>
              </div>

              {!validation.isValid ? (
                <div className="mt-3 rounded-2xl border border-dashed border-black/15 bg-white p-4 text-center">
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-apple-surface text-apple-secondary">
                    <Lock className="h-4 w-4" />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-apple-ink">
                    Payment Locked
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-apple-secondary">
                    Complete all required shipping details on the left to unlock{" "}
                    {paymentMethod === "card"
                      ? "Debit / Credit Card checkout"
                      : "PayPal checkout"}
                    .
                  </p>
                  <button
                    type="button"
                    disabled
                    className="mt-3.5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-black/10 px-5 py-3 text-xs font-semibold text-apple-muted"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Complete Shipping Details to Pay</span>
                  </button>
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-black/[0.08] bg-white p-4">
                  <p className="mb-3 text-center text-[11px] text-apple-secondary">
                    {paymentMethod === "card"
                      ? `Pay with any debit or credit card (no PayPal account needed). Processed securely via ${STORE_CONFIG.storeName} PayPal Merchant.`
                      : `Sign in to PayPal to complete your order securely.`}
                  </p>

                  {statusMessage && (
                    <p className="mb-3 text-center text-xs font-medium text-apple-blue">
                      {statusMessage}
                    </p>
                  )}

                  {paypalClientId ? (
                    <PayPalScriptProvider
                      options={{
                        clientId: paypalClientId,
                        currency: STORE_CONFIG.currency.code,
                        intent: "capture",
                        enableFunding: "card",
                        disableFunding: "paylater,venmo",
                      }}
                    >
                      {paymentMethod === "card" ? (
                        <PayPalButtons
                          key="card-button"
                          fundingSource={FUNDING.CARD}
                          style={{
                            layout: "vertical",
                            shape: "pill",
                            color: "black",
                          }}
                          forceReRender={[total, paymentMethod]}
                          createOrder={async () => {
                            try {
                              return await createServerPayPalOrder();
                            } catch (err) {
                              setServerError(
                                err instanceof Error
                                  ? err.message
                                  : "Unable to start card checkout"
                              );
                              setStatusMessage(null);
                              throw err;
                            }
                          }}
                          onApprove={async (data) => {
                            try {
                              await captureServerPayPalOrder(data.orderID);
                            } catch (err) {
                              setServerError(
                                err instanceof Error
                                  ? err.message
                                  : "Card payment capture failed"
                              );
                              setStatusMessage(null);
                            }
                          }}
                          onError={(err) => {
                            setServerError(
                              err instanceof Error
                                ? err.message
                                : "Card checkout encountered an error."
                            );
                            setStatusMessage(null);
                          }}
                        >
                          {/* Fallback if standalone CARD funding is ineligible in buyer region */}
                          <div>
                            <p className="mb-2 text-center text-[11px] text-apple-secondary">
                              Use PayPal Guest Checkout below to pay with your Debit or Credit Card:
                            </p>
                            <PayPalButtons
                              key="card-fallback-button"
                              style={{
                                layout: "vertical",
                                shape: "pill",
                                label: "pay",
                              }}
                              forceReRender={[total, paymentMethod]}
                              createOrder={async () => {
                                try {
                                  return await createServerPayPalOrder();
                                } catch (err) {
                                  setServerError(
                                    err instanceof Error
                                      ? err.message
                                      : "Unable to start checkout"
                                  );
                                  setStatusMessage(null);
                                  throw err;
                                }
                              }}
                              onApprove={async (data) => {
                                try {
                                  await captureServerPayPalOrder(data.orderID);
                                } catch (err) {
                                  setServerError(
                                    err instanceof Error
                                      ? err.message
                                      : "Payment capture failed"
                                  );
                                  setStatusMessage(null);
                                }
                              }}
                              onError={(err) => {
                                setServerError(
                                  err instanceof Error
                                    ? err.message
                                    : "Checkout encountered an error."
                                );
                                setStatusMessage(null);
                              }}
                            />
                          </div>
                        </PayPalButtons>
                      ) : (
                        <PayPalButtons
                          key="paypal-wallet-button"
                          fundingSource={FUNDING.PAYPAL}
                          style={{
                            layout: "vertical",
                            shape: "pill",
                            label: "paypal",
                          }}
                          forceReRender={[total, paymentMethod]}
                          createOrder={async () => {
                            try {
                              return await createServerPayPalOrder();
                            } catch (err) {
                              setServerError(
                                err instanceof Error
                                  ? err.message
                                  : "Unable to start PayPal checkout"
                              );
                              setStatusMessage(null);
                              throw err;
                            }
                          }}
                          onApprove={async (data) => {
                            try {
                              await captureServerPayPalOrder(data.orderID);
                            } catch (err) {
                              setServerError(
                                err instanceof Error
                                  ? err.message
                                  : "PayPal payment capture failed"
                              );
                              setStatusMessage(null);
                            }
                          }}
                          onError={(err) => {
                            setServerError(
                              err instanceof Error
                                ? err.message
                                : "PayPal checkout encountered an error."
                            );
                            setStatusMessage(null);
                          }}
                        />
                      )}
                    </PayPalScriptProvider>
                  ) : (
                    <div>
                      <button
                        type="button"
                        onClick={handleDemoPayPalCheckout}
                        disabled={submitting}
                        className={`flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition disabled:opacity-50 ${
                          paymentMethod === "paypal"
                            ? "bg-[#0070BA] hover:bg-[#005EA6]"
                            : "bg-apple-ink hover:bg-neutral-800"
                        }`}
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>
                          {submitting
                            ? "Processing Payment..."
                            : paymentMethod === "paypal"
                            ? `Pay ${formatPrice(total)} with PayPal (Demo)`
                            : `Pay ${formatPrice(total)} by Card (Demo)`}
                        </span>
                      </button>
                      <p className="mt-2.5 text-center text-[11px] leading-relaxed text-apple-secondary">
                        Set{" "}
                        <code className="font-mono text-apple-ink">
                          NEXT_PUBLIC_PAYPAL_CLIENT_ID
                        </code>{" "}
                        in <code className="font-mono text-apple-ink">.env</code>{" "}
                        for live Debit/Credit Card &amp; PayPal payments.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2 rounded-2xl border border-black/[0.06] bg-white p-4 text-xs text-apple-secondary">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-apple-blue" />
                <span>Estimated delivery: {STORE_CONFIG.shipping.estimatedDays}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-apple-blue" />
                <span>
                  {STORE_CONFIG.returnWindowDays}-day returns &amp;{" "}
                  {STORE_CONFIG.warrantyYears}-year warranty
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
