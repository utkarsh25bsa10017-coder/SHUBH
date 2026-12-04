import type { Metadata, Viewport } from "next";
import { Cormorant, Jost } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getCollections } from "@/lib/shopify";
import { SITE, SITE_URL, STORE_DOMAIN } from "@/lib/site";

const heading = Cormorant({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-heading", display: "swap" });
const body = Jost({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#F8F5F0", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const collections = await getCollections().catch(() => []);
  return (
    <html lang="en-IN" className={`${heading.variable} ${body.variable}`}>
      <head>
        <link rel="preconnect" href="https://cdn.shopify.com" crossOrigin="" />
        <link rel="dns-prefetch" href={`https://${STORE_DOMAIN}`} />
      </head>
      <body>
        <Providers>
          <Header />
          <main>{children}</main>
          <Footer collections={collections} />
        </Providers>
      </body>
    </html>
  );
}
