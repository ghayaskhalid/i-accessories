import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

const POLICY_LINKS = [
  { href: "/policies/privacy", label: "Privacy Policy" },
  { href: "/policies/terms", label: "Terms of Service" },
  { href: "/policies/shipping", label: "Shipping Policy" },
  { href: "/return-refund-policy", label: "Return & Refund Policy" },
];

export function PolicyShell({
  title,
  subtitle,
  lastUpdated = "December 2026",
  activePath,
  children,
}: {
  title: string;
  subtitle: string;
  lastUpdated?: string;
  activePath: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs text-apple-secondary"
      >
        <Link href="/" className="hover:text-apple-ink">
          {STORE_CONFIG.storeName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span>Policies</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-apple-ink">{title}</span>
      </nav>

      {/* Quick Policy Navigation */}
      <div className="mb-8 flex flex-wrap gap-2">
        {POLICY_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activePath === link.href
                ? "bg-apple-ink text-white"
                : "border border-black/[0.08] bg-apple-surface text-apple-secondary hover:text-apple-ink"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      <article className="rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-10">
        <header className="border-b border-black/[0.08] pb-6">
          <p className="text-xs font-medium uppercase tracking-wider text-apple-blue">
            {STORE_CONFIG.storeName} Legal &amp; Compliance
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-apple-ink">
            {title}
          </h1>
          <p className="mt-2 text-sm text-apple-secondary">{subtitle}</p>
          <p className="mt-3 font-mono text-[11px] text-apple-muted">
            Last updated: {lastUpdated} · Contact: {STORE_CONFIG.supportEmail}
          </p>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-apple-secondary [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-apple-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          {children}
        </div>
      </article>
    </div>
  );
}
