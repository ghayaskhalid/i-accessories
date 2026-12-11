"use client";

import Image from "next/image";
import { useState } from "react";
import { STORE_CONFIG } from "@/config/store";
import type { ProductCategory } from "@/types/store";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  category?: ProductCategory;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

function CategorySchematicSvg({
  category = "CASES",
  label,
}: {
  category?: ProductCategory;
  label: string;
}) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-apple-surface p-6 text-apple-secondary">
      <svg
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-24 w-24 text-apple-ink"
        aria-hidden="true"
      >
        {category === "CASES" && (
          <>
            <rect
              x="44"
              y="18"
              width="72"
              height="124"
              rx="16"
              stroke="#1D1D1F"
              strokeWidth="2"
            />
            <rect
              x="52"
              y="26"
              width="26"
              height="26"
              rx="7"
              stroke="#86868B"
              strokeWidth="1.75"
            />
            <circle cx="60" cy="34" r="3" fill="#1D1D1F" />
            <circle cx="70" cy="44" r="3" fill="#86868B" />
            <circle
              cx="80"
              cy="86"
              r="18"
              stroke="#0071E3"
              strokeWidth="1.75"
              strokeDasharray="4 3"
            />
            <line x1="80" y1="108" x2="80" y2="118" stroke="#0071E3" strokeWidth="1.75" />
          </>
        )}
        {category === "SCREEN_PROTECTORS" && (
          <>
            <rect
              x="42"
              y="18"
              width="76"
              height="124"
              rx="14"
              stroke="#1D1D1F"
              strokeWidth="2"
            />
            <rect
              x="49"
              y="25"
              width="62"
              height="110"
              rx="10"
              stroke="#86868B"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <path
              d="M58 46L96 84M66 36L104 74"
              stroke="#0071E3"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <rect x="68" y="29" width="24" height="5" rx="2.5" fill="#86868B" />
          </>
        )}
        {category === "CHARGERS" && (
          <>
            <rect
              x="42"
              y="38"
              width="76"
              height="76"
              rx="14"
              stroke="#1D1D1F"
              strokeWidth="2"
            />
            <line x1="64" y1="22" x2="64" y2="38" stroke="#86868B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="96" y1="22" x2="96" y2="38" stroke="#86868B" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="58" y="88" width="16" height="8" rx="4" stroke="#0071E3" strokeWidth="1.75" />
            <rect x="86" y="88" width="16" height="8" rx="4" stroke="#0071E3" strokeWidth="1.75" />
            <path d="M84 54L74 68H83L77 80L89 65H80L84 54Z" fill="#1D1D1F" />
          </>
        )}
        {category === "CABLES" && (
          <>
            <rect x="34" y="42" width="20" height="28" rx="4" stroke="#1D1D1F" strokeWidth="2" />
            <rect x="38" y="30" width="12" height="12" rx="2" stroke="#86868B" strokeWidth="1.75" />
            <rect x="106" y="42" width="20" height="28" rx="4" stroke="#1D1D1F" strokeWidth="2" />
            <rect x="110" y="30" width="12" height="12" rx="2" stroke="#86868B" strokeWidth="1.75" />
            <path
              d="M44 70C44 124 116 124 116 70"
              stroke="#0071E3"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}
        {category === "MAGSAFE" && (
          <>
            <circle cx="80" cy="64" r="32" stroke="#1D1D1F" strokeWidth="2" />
            <circle cx="80" cy="64" r="20" stroke="#0071E3" strokeWidth="1.75" strokeDasharray="4 3" />
            <line x1="80" y1="96" x2="80" y2="128" stroke="#86868B" strokeWidth="2.5" />
            <rect x="48" y="128" width="64" height="10" rx="5" stroke="#1D1D1F" strokeWidth="2" />
          </>
        )}
        {category === "AUDIO" && (
          <>
            <path
              d="M40 84C40 58 58 38 80 38C102 38 120 58 120 84"
              stroke="#1D1D1F"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <rect x="34" y="80" width="16" height="34" rx="8" stroke="#1D1D1F" strokeWidth="2" />
            <rect x="110" y="80" width="16" height="34" rx="8" stroke="#1D1D1F" strokeWidth="2" />
            <circle cx="80" cy="96" r="10" stroke="#0071E3" strokeWidth="1.75" strokeDasharray="3 3" />
          </>
        )}
        {category === "WALLETS_ACCESSORIES" && (
          <>
            <rect x="46" y="34" width="68" height="92" rx="12" stroke="#1D1D1F" strokeWidth="2" />
            <path d="M46 62H114" stroke="#86868B" strokeWidth="1.75" />
            <path d="M68 62C72 70 88 70 92 62" stroke="#0071E3" strokeWidth="2" strokeLinecap="round" />
            <circle cx="80" cy="95" r="12" stroke="#0071E3" strokeWidth="1.75" strokeDasharray="4 3" />
          </>
        )}
      </svg>
      <span className="mt-3 font-mono text-[10px] tracking-[0.12em] text-apple-secondary">
        {STORE_CONFIG.storeName} · {category.replace("_", " ")}
      </span>
      <span className="mt-1 line-clamp-1 max-w-[90%] text-center text-xs text-apple-muted">
        {label}
      </span>
    </div>
  );
}

export function ProductImage({
  src,
  alt,
  category = "CASES",
  fill = false,
  width = 800,
  height = 800,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
  className = "",
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <CategorySchematicSvg category={category} label={alt} />;
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={className}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
