"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Authentication failed");
      }

      const nextParam = searchParams.get("next");
      const safeNext =
        nextParam && nextParam.startsWith("/admin") ? nextParam : "/admin";
      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-20 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-apple-secondary hover:text-apple-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {STORE_CONFIG.storeName}
      </Link>

      <div className="mt-6 rounded-3xl border border-black/[0.08] bg-white p-8 shadow-sm">
        <Image
          src="/logo.svg"
          alt={STORE_CONFIG.storeName}
          width={170}
          height={32}
          unoptimized
          priority
          className="h-8 w-auto"
        />

        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-apple-ink">
          Admin Sign In
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-apple-secondary">
          Enter your administrator password to manage {STORE_CONFIG.storeName} orders, inventory, and product imagery.
        </p>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-apple-ink"
            >
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD"
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-apple-surface px-3.5 py-2.5 text-sm text-apple-ink placeholder:text-apple-muted outline-none transition focus:border-apple-blue focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-apple-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? "Signing in..." : "Sign In to Dashboard"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-apple-secondary">
          Loading...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
