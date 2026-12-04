import type { MetadataRoute } from "next";
import { getCollections, getProducts } from "@/lib/shopify";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections] = await Promise.all([getProducts(), getCollections()]);
  return [
    { url: SITE_URL, priority: 1 },
    ...collections.map((c) => ({ url: `${SITE_URL}/collections/${c.handle}`, priority: 0.8 })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.handle}`, priority: 0.9 })),
  ];
}
