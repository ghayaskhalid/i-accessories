export interface StoreCurrencyConfig {
  code: string;
  symbol: string;
  locale: string;
}

export interface CategoryMeta {
  slug:
    | "CASES"
    | "SCREEN_PROTECTORS"
    | "CHARGERS"
    | "CABLES"
    | "MAGSAFE"
    | "AUDIO"
    | "WALLETS_ACCESSORIES";
  label: string;
  shortLabel: string;
  description: string;
}

export const STORE_CONFIG = {
  storeName: "i-accessories",
  domain: "https://i-accessories.vercel.app",
  brandTagline: "Precision-Engineered iPhone Gear",
  brandDescription:
    "Aerospace-grade aramid fiber cases, sapphire-hardened glass, Qi2 magnetic power, and GaN fast-charging essentials built exclusively for iPhone.",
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
      label: "Cases",
      shortLabel: "Cases",
      description:
        "Ultra-thin aramid weave, crystal anti-yellowing, and full-grain leather MagSafe protection.",
    },
    {
      slug: "SCREEN_PROTECTORS",
      label: "Screen Protectors",
      shortLabel: "Screen Protectors",
      description:
        "Sapphire-infused tempered glass and edge-to-edge privacy shields with dust-free trays.",
    },
    {
      slug: "CHARGERS",
      label: "Chargers",
      shortLabel: "Chargers",
      description:
        "Compact Gallium Nitride wall adapters and travel power hubs engineered for peak iPhone PD.",
    },
    {
      slug: "CABLES",
      label: "Cables",
      shortLabel: "Cables",
      description:
        "Kevlar-core 240W USB-C and right-angle gaming cables tested to 35,000+ bends.",
    },
    {
      slug: "MAGSAFE",
      label: "MagSafe & Power Banks",
      shortLabel: "MagSafe",
      description:
        "Qi2 15W magnetic stands, wireless power banks, and anodized aluminum car mounts.",
    },
    {
      slug: "AUDIO",
      label: "Audio & EarPods",
      shortLabel: "Audio",
      description:
        "Apple EarPods, USB-C audio adapters, and wireless sound gear tuned for iPhone.",
    },
    {
      slug: "WALLETS_ACCESSORIES",
      label: "Wallets & Accessories",
      shortLabel: "Wallets & Gear",
      description:
        "Magnetic leather wallets, AirTag holders, tripods, and everyday iPhone carry essentials.",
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
