// ── Store-wide settings. Edit these to change copy without touching components. ──

export const STORE_DOMAIN =
  process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || "sabkidukaan-4.myshopify.com";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const SITE = {
  name: "SABKI DUKAN",
  tagline: "Har Din Kuch Naya, Har Kisi Ke Liye.",
  heroTitle: "Discover Something New, Every Day.",
  heroText:
    "Explore useful finds, everyday essentials and exciting products for every part of your life.",
  description:
    "SABKI DUKAN — useful finds, everyday essentials and exciting products for home, kitchen, beauty, car, gadgets and pooja.",
};

/**
 * Quantity offers. These are DISPLAYED here, but the actual price reduction is applied by
 * Shopify automatic discounts at checkout (see README → "Discounts"). Keep both in sync.
 */
export const TIERS = [
  { qty: 1, off: 0, label: "Buy 1", note: "Standard price" },
  { qty: 2, off: 5, label: "Buy 2", note: "Save 5%", badge: "Popular" },
  { qty: 3, off: 10, label: "Buy 3", note: "Save 10%", badge: "Best value" },
] as const;

export type Tier = (typeof TIERS)[number];

export function tierFor(qty: number): Tier {
  let t: Tier = TIERS[0];
  for (const x of TIERS) if (qty >= x.qty) t = x;
  return t;
}

export function nextTier(qty: number): Tier | undefined {
  return TIERS.find((t) => t.qty > qty && t.off > 0);
}

/** Trust badges under the buy buttons. Only list promises your store actually keeps. */
export const TRUST = [
  { icon: "lock", title: "Secure checkout", text: "Payments processed by Shopify" },
  { icon: "truck", title: "Delivery across India", text: "Tracking shared once shipped" },
  { icon: "chat", title: "Real support", text: "We reply to every message" },
] as const;

export const POLICY_LINKS = [
  { href: `https://${STORE_DOMAIN}/policies/shipping-policy`, label: "Shipping Policy" },
  { href: `https://${STORE_DOMAIN}/policies/refund-policy`, label: "Refund Policy" },
  { href: `https://${STORE_DOMAIN}/policies/privacy-policy`, label: "Privacy Policy" },
  { href: `https://${STORE_DOMAIN}/policies/terms-of-service`, label: "Terms of Service" },
  { href: `https://${STORE_DOMAIN}/pages/contact`, label: "Contact Us" },
];
