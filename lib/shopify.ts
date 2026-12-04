import { cache } from "react";
import { STORE_DOMAIN } from "./site";

/**
 * Product data comes from the store's public JSON endpoints (/products.json, /collections.json).
 * No API token needed. Pages are statically generated and refreshed every REVALIDATE seconds.
 */
export const REVALIDATE = 600;

type RawImage = { id: number; src: string; width: number; height: number; alt?: string | null };
type RawVariant = {
  id: number;
  title: string;
  price: string;
  compare_at_price: string | null;
  available: boolean;
  option1: string | null;
  option2: string | null;
  option3: string | null;
  featured_image: { src: string } | null;
};
type RawProduct = {
  id: number;
  title: string;
  handle: string;
  body_html: string | null;
  vendor: string;
  product_type: string;
  images: RawImage[];
  variants: RawVariant[];
  options: { name: string; values: string[] }[];
};
type RawCollection = {
  handle: string;
  title: string;
  description?: string;
  products_count: number;
  image?: { src: string; width: number; height: number; alt?: string | null } | null;
};

export type Img = { src: string; width: number; height: number; alt: string };
export type Variant = {
  id: string;
  title: string;
  price: number;
  compareAt: number | null;
  available: boolean;
  options: string[];
  image: string | null;
};
export type Product = {
  id: string;
  handle: string;
  title: string;
  descriptionHtml: string;
  excerpt: string;
  images: Img[];
  variants: Variant[];
  options: { name: string; values: string[] }[];
  collections: string[];
  price: number;
  compareAt: number | null;
  available: boolean;
};
export type Collection = {
  handle: string;
  title: string;
  description: string;
  count: number;
  image: Img | null;
};
/** Small shape sent to the browser for grids (keeps page payload light). */
export type CardProduct = Pick<
  Product,
  "handle" | "title" | "price" | "compareAt" | "available" | "collections"
> & { image: Img | null; image2: Img | null; variantId: string; singleVariant: boolean };

async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(`https://${STORE_DOMAIN}${path}`, {
    headers: { accept: "application/json" },
    next: { revalidate: REVALIDATE },
  });
  if (!res.ok) throw new Error(`Shopify ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

async function fetchAllProducts(base: string): Promise<RawProduct[]> {
  const all: RawProduct[] = [];
  for (let page = 1; page <= 20; page++) {
    const sep = base.includes("?") ? "&" : "?";
    const { products } = await getJSON<{ products: RawProduct[] }>(
      `${base}${sep}limit=250&page=${page}`,
    );
    all.push(...products);
    if (products.length < 250) break;
  }
  return all;
}

const num = (s: string | null) => (s == null || s === "" ? null : Number(s));
const stripTags = (h: string) =>
  h
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/** Remove scripts/inline styles/handlers from supplier HTML and lazy-load its images. */
function cleanHtml(html: string) {
  return html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\s(style|class|width|height|data-[\w-]+)\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/<img\s/gi, '<img loading="lazy" decoding="async" ')
    .replace(/<(p|span|div)>\s*(&nbsp;)?\s*<\/\1>/gi, "");
}

/** Supplier imports prefix variant names with "1. Product name" — tidy that up. */
const cleanVariantTitle = (t: string) => t.replace(/^\d+\.\s*/, "").trim();

function normalize(p: RawProduct, collectionMap: Map<string, string[]>): Product {
  const images: Img[] = p.images.map((im) => ({
    src: im.src,
    width: im.width || 800,
    height: im.height || 800,
    alt: im.alt || p.title,
  }));
  const variants: Variant[] = p.variants.map((v) => {
    const price = Number(v.price);
    const cmp = num(v.compare_at_price);
    return {
      id: String(v.id),
      title: cleanVariantTitle(v.title),
      price,
      // Only treat compare-at as an MRP when it's actually higher than the selling price.
      compareAt: cmp && cmp > price ? cmp : null,
      available: v.available,
      options: [v.option1, v.option2, v.option3].filter((o): o is string => o != null),
      image: v.featured_image?.src ?? null,
    };
  });
  const realOptions = variants.length > 1 ? p.options : [];
  const text = stripTags(p.body_html || "");
  // Many supplier imports have a description that only repeats the title — treat as empty.
  const meaningful =
    text.length > 40 && text.toLowerCase() !== p.title.toLowerCase().trim();
  const first = variants.find((v) => v.available) ?? variants[0];
  return {
    id: String(p.id),
    handle: p.handle,
    title: p.title.replace(/\s+/g, " ").trim(),
    descriptionHtml: meaningful ? cleanHtml(p.body_html || "") : "",
    excerpt: meaningful
      ? text.slice(0, 155)
      : `Shop ${p.title.trim()} online at SABKI DUKAN. Buy 2 & save 5%, buy 3 & save 10%.`,
    images,
    variants,
    options: realOptions,
    collections: collectionMap.get(p.handle) ?? [],
    price: first?.price ?? 0,
    compareAt: first?.compareAt ?? null,
    available: variants.some((v) => v.available),
  };
}

export const getCollections = cache(async (): Promise<Collection[]> => {
  const { collections } = await getJSON<{ collections: RawCollection[] }>(
    "/collections.json?limit=250",
  );
  return collections
    .filter((c) => c.products_count > 0 && c.handle !== "frontpage" && c.handle !== "all")
    .map((c) => ({
      handle: c.handle,
      title: c.title,
      description: stripTags(c.description || ""),
      count: c.products_count,
      image: c.image
        ? { src: c.image.src, width: c.image.width, height: c.image.height, alt: c.image.alt || c.title }
        : null,
    }));
});

const getCollectionMap = cache(async () => {
  const map = new Map<string, string[]>();
  const cols = await getCollections();
  await Promise.all(
    cols.map(async (c) => {
      const prods = await fetchAllProducts(`/collections/${c.handle}/products.json`);
      for (const p of prods) map.set(p.handle, [...(map.get(p.handle) ?? []), c.handle]);
    }),
  );
  return map;
});

export const getProducts = cache(async (): Promise<Product[]> => {
  const [raw, map] = await Promise.all([fetchAllProducts("/products.json"), getCollectionMap()]);
  return raw.map((p) => normalize(p, map));
});

export async function getProduct(handle: string) {
  const all = await getProducts();
  return all.find((p) => p.handle === handle) ?? null;
}

export function toCard(p: Product): CardProduct {
  const v = p.variants.find((x) => x.available) ?? p.variants[0];
  return {
    handle: p.handle,
    title: p.title,
    price: p.price,
    compareAt: p.compareAt,
    available: p.available,
    collections: p.collections,
    image: p.images[0] ?? null,
    image2: p.images[1] ?? null,
    variantId: v?.id ?? "",
    singleVariant: p.variants.length === 1,
  };
}
