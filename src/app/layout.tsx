import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { CatalogFilterProvider } from "@/components/CatalogFilterProvider";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { STORE_CONFIG } from "@/config/store";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(STORE_CONFIG.domain),
  title: {
    default: `${STORE_CONFIG.storeName} — ${STORE_CONFIG.brandTagline}`,
    template: `%s | ${STORE_CONFIG.storeName}`,
  },
  description: STORE_CONFIG.brandDescription,
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: ["/favicon.svg"],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: `${STORE_CONFIG.storeName} — ${STORE_CONFIG.brandTagline}`,
    description: STORE_CONFIG.brandDescription,
    url: STORE_CONFIG.domain,
    siteName: STORE_CONFIG.storeName,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-apple-bg font-sans text-apple-ink flex flex-col">
        <CartProvider>
          <CatalogFilterProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CartDrawer />
          </CatalogFilterProvider>
        </CartProvider>
      </body>
    </html>
  );
}
