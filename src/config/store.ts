export interface StoreCurrencyConfig {
  code: string;
  symbol: string;
  locale: string;
}

export interface CategoryMeta {
  slug:
    | "CASES"
    | "IPAD_ACCESSORIES"
    | "MAC_ACCESSORIES"
    | "CHARGERS"
    | "CABLES"
    | "SCREEN_PROTECTORS"
    | "AUDIO";
  label: string;
  shortLabel: string;
  description: string;
}

export const STORE_CONFIG = {
  storeName: "i-accessories",
  domain: "https://i-accessories.vercel.app",
  brandTagline: "Essential Gear for iPhone, iPad & Mac",
  brandDescription:
    "Curated iPhone cases, iPad & Mac accessories, GaN chargers & power banks, braided cables, screen protectors, and audio essentials — shipped fast in USD.",
  supportEmail: "support@i-accessories.vercel.app",
  currency: {
    code: "USD",
    symbol: "$",
    locale: "en-US",
  } satisfies StoreCurrencyConfig,
  shipping: {
    standardFee: 5.99,
    freeShippingThreshold: 50,
    estimatedDays: "2–4 business days",
  },
  orderPrefix: "ORD",
  warrantyYears: 2,
  returnWindowDays: 30,
  iphoneModels: [
    "iPhone 17 Pro Max",
    "iPhone 17 Pro",
    "iPhone 17",
    "iPhone 16 Pro Max",
    "iPhone 16 Pro",
    "iPhone 16",
    "iPhone 15 Pro Max",
    "iPhone 15 Pro",
    "iPhone 14",
  ] as const,
  categories: [
    {
      slug: "CASES",
      label: "iPhone Cases",
      shortLabel: "iPhone Cases",
      description:
        "MagSafe aramid weave, crystal anti-yellowing, and Apple Silicone protection for iPhone.",
    },
    {
      slug: "IPAD_ACCESSORIES",
      label: "iPad Accessories",
      shortLabel: "iPad",
      description:
        "Folio cases, stylus keyboards, magnetic stands, and rugged covers built for iPad.",
    },
    {
      slug: "MAC_ACCESSORIES",
      label: "Mac Accessories",
      shortLabel: "Mac",
      description:
        "USB-C multiport hubs, slim laptop sleeves, keyboards, and desktop productivity gear.",
    },
    {
      slug: "CHARGERS",
      label: "Chargers & Power Banks",
      shortLabel: "Chargers",
      description:
        "GaN wall adapters, MagSafe wireless chargers, and slim high-capacity power banks.",
    },
    {
      slug: "CABLES",
      label: "Cables & Cords",
      shortLabel: "Cables",
      description:
        "Braided 240W USB-C, Thunderbolt, and MFi Lightning cords built for daily carry.",
    },
    {
      slug: "SCREEN_PROTECTORS",
      label: "Screen Protectors",
      shortLabel: "Screen Protectors",
      description:
        "Tempered glass, anti-reflective optical films, and camera lens protection shields.",
    },
    {
      slug: "AUDIO",
      label: "Audio & Straps",
      shortLabel: "Audio & Straps",
      description:
        "Apple EarPods, wireless headphones, Apple Watch bands, and carry straps.",
    },
  ] satisfies CategoryMeta[],
} as const;

export function formatPrice(amount: number | string): string {
  const numeric = typeof amount === "string" ? parseFloat(amount) : amount;
  if (Number.isNaN(numeric)) {
    return `${STORE_CONFIG.currency.symbol}0.00`;
  }
  return new Intl.NumberFormat(STORE_CONFIG.currency.locale, {
    style: "currency",
    currency: STORE_CONFIG.currency.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function getCategoryMeta(category: string): CategoryMeta | undefined {
  return STORE_CONFIG.categories.find((c) => c.slug === category);
}
