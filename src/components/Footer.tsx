import Image from "next/image";
import Link from "next/link";
import { Lock, RotateCcw, Truck } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

export function Footer() {
  return (
    <footer className="border-t border-black/[0.08] bg-apple-surface">
      {/* Store Guarantees Strip */}
      <div className="border-b border-black/[0.06]">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-black/[0.08] bg-white text-apple-ink">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-apple-ink">
                Secure PayPal Checkout
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-apple-secondary">
                Encrypted PayPal Orders v2 processing with server-verified pricing and buyer protection.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-black/[0.08] bg-white text-apple-ink">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-apple-ink">
                Fast Tracked Shipping
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-apple-secondary">
                Rapid {STORE_CONFIG.shipping.estimatedDays} dispatch with end-to-end order tracking included.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-black/[0.08] bg-white text-apple-ink">
              <RotateCcw className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-apple-ink">
                {STORE_CONFIG.returnWindowDays}-Day Returns
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-apple-secondary">
                Simple, no-hassle returns within {STORE_CONFIG.returnWindowDays} days plus a {STORE_CONFIG.warrantyYears}-year hardware warranty.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center transition-opacity hover:opacity-80"
              aria-label={`${STORE_CONFIG.storeName} home`}
            >
              <Image
                src="/logo.svg"
                alt={STORE_CONFIG.storeName}
                width={170}
                height={32}
                unoptimized
                className="h-8 w-auto"
              />
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-apple-secondary">
              {STORE_CONFIG.brandDescription}
            </p>
            <p className="mt-3 font-mono text-xs text-apple-muted">
              {STORE_CONFIG.supportEmail}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-apple-ink">
              Categories
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs text-apple-secondary">
              <li>
                <Link href="/#catalog" className="transition hover:text-apple-ink">
                  All Accessories
                </Link>
              </li>
              {STORE_CONFIG.categories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/?category=${cat.slug}#catalog`}
                    className="transition hover:text-apple-ink"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-apple-ink">
              Policies
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs text-apple-secondary">
              <li>
                <Link
                  href="/policies/privacy"
                  className="transition hover:text-apple-ink"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/terms"
                  className="transition hover:text-apple-ink"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/shipping"
                  className="transition hover:text-apple-ink"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/refunds"
                  className="transition hover:text-apple-ink"
                >
                  Refund &amp; Return Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-apple-ink">
              Customer Care
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs text-apple-secondary">
              <li>
                <Link
                  href="/track-order"
                  className="font-medium text-apple-ink transition hover:text-apple-blue"
                >
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="transition hover:text-apple-ink">
                  Checkout
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${STORE_CONFIG.supportEmail}`}
                  className="transition hover:text-apple-ink"
                >
                  Contact Support
                </a>
              </li>
              <li>
                <Link href="/admin" className="transition hover:text-apple-ink">
                  Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-black/[0.06] pt-6 text-xs text-apple-muted sm:flex-row">
          <p>
            © {new Date().getFullYear()} {STORE_CONFIG.storeName}. All rights reserved.
          </p>
          <p className="font-mono">
            {STORE_CONFIG.currency.code} ({STORE_CONFIG.currency.symbol})
          </p>
        </div>
      </div>
    </footer>
  );
}
