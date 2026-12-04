import { cache } from "react";
import { STORE_DOMAIN } from "./site";
import { SF_TOKEN } from "./storefront";

/**
 * Catalogue comes from the Shopify Storefront API (one paginated query, cached).
 * Pages are statically generated and refreshed every REVALIDATE seconds (ISR).
 */
export const REVALIDATE = 600;
const API_VERSION = "2026-10";

type SfImage = { url: string; width: number | null; height: number | null; altText: string | null };
type SfProduct = {
  id: string;
  handle: string;
  title: string;
  descriptionHtml: string;
  collections: { nodes: { handle: string }[] };
  images: { nodes: SfImage[] };
  options: { name: string; optionValues: { name: string }[] }[];
  variants: {
    nodes: {
      id: string;
      title: string;
      availableForSale: boolean;
      price: { amount: string };
      compareAtPrice: { amount: string } | null;
      selectedOptions: { value: string }[];
      image: { url: string } | null;
    }[];
  };
};
type SfCollection = { handle: string; title: string; description: string; image: SfImage | null };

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

const QUERY = /* GraphQL */ `
  query Catalogue($after: String) {
    products(first: 100, after: $after, sortKey: CREATED_AT, reverse: true) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id handle title descriptionHtml
        collections(first: 10) { nodes { handle } }
        images(first: 20) { nodes { url width height altText } }
        options { name optionValues { name } }
        variants(first: 100) {
          nodes {
            id title availableForSale
            price { amount } compareAtPrice { amount }
            selectedOptions { value }
            image { url }
          }
        }
      }
    }
    collections(first: 50) { nodes { handle title description image { url width height altText } } }
  }`;

async function sf<T>(variables: Record<string, unknown>, attempt = 0): Promise<T> {
  const res = await fetch(`https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": SF_TOKEN },
    body: JSON.stringify({ query: QUERY, variables }),
    next: { revalidate: REVALIDATE },
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    await new Promise((r) => setTimeout(r, 800 * 2 ** attempt));
    return sf<T>(variables, attempt + 1);
  }
  if (!res.ok) throw new Error(`Storefront API ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

type Data = { products: { pageInfo: { hasNextPage: boolean; endCursor: string }; nodes: SfProduct[] }; collections: { nodes: SfCollection[] } };

async function loadCatalogue() {
  const products: SfProduct[] = [];
  let collections: SfCollection[] = [];
  let after: string | null = null;
  for (let i = 0; i < 20; i++) {
    const d: Data = await sf<Data>({ after });
    products.push(...d.products.nodes);
    if (i === 0) collections = d.collections.nodes;
    if (!d.products.pageInfo.hasNextPage) break;
    after = d.products.pageInfo.endCursor;
  }
  return { products, collections };
}

// One fetch per server process per minute, shared by every page being rendered (avoids rate limits).
let memo: { at: number; p: ReturnType<typeof loadCatalogue> } | null = null;
function catalogue() {
  if (!memo || Date.now() - memo.at > 60_000) {
    const p = loadCatalogue();
    memo = { at: Date.now(), p };
    p.catch(() => { if (memo?.p === p) memo = null; });
  }
  return memo.p;
}

const idOf = (gid: string) => gid.split("/").pop() ?? gid;
const toImg = (i: SfImage, alt: string): Img => ({
  src: i.url, width: i.width || 800, height: i.height || 800, alt: i.altText || alt,
});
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

function normalize(p: SfProduct): Product {
  const title = p.title.replace(/\s+/g, " ").trim();
  const images = p.images.nodes.map((i) => toImg(i, title));
  const variants: Variant[] = p.variants.nodes.map((v) => {
    const price = Number(v.price.amount);
    const cmp = v.compareAtPrice ? Number(v.compareAtPrice.amount) : null;
    return {
      id: idOf(v.id),
      title: cleanVariantTitle(v.title),
      price,
      // Only treat compare-at as an MRP when it's actually higher than the selling price.
      compareAt: cmp && cmp > price ? cmp : null,
      available: v.availableForSale,
      options: v.selectedOptions.map((o) => o.value),
      image: v.image?.url ?? null,
    };
  });
  const text = stripTags(p.descriptionHtml || "");
  // Many supplier imports have a description that only repeats the title — treat as empty.
  const meaningful = text.length > 40 && text.toLowerCase() !== title.toLowerCase();
  const first = variants.find((v) => v.available) ?? variants[0];
  return {
    id: idOf(p.id),
    handle: p.handle,
    title,
    descriptionHtml: meaningful ? cleanHtml(p.descriptionHtml) : "",
    excerpt: meaningful
      ? text.slice(0, 155)
      : `Shop ${title} online at SABKI DUKAN. Buy 2 & save 5%, buy 3 & save 10%.`,
    images,
    variants,
    options: variants.length > 1 ? p.options.map((o) => ({ name: o.name, values: o.optionValues.map((v) => v.name) })) : [],
    collections: p.collections.nodes.map((c) => c.handle).filter((h) => h !== "frontpage"),
    price: first?.price ?? 0,
    compareAt: first?.compareAt ?? null,
    available: variants.some((v) => v.available),
  };
}

export const getProducts = cache(async (): Promise<Product[]> => {
  const { products } = await catalogue();
  return products.map(normalize);
});

export const getCollections = cache(async (): Promise<Collection[]> => {
  const [{ collections }, products] = await Promise.all([catalogue(), getProducts()]);
  return collections
    .filter((c) => c.handle !== "frontpage" && c.handle !== "all")
    .map((c) => ({
      handle: c.handle,
      title: c.title,
      description: stripTags(c.description || ""),
      count: products.filter((p) => p.collections.includes(c.handle)).length,
      image: c.image ? toImg(c.image, c.title) : null,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => a.title.localeCompare(b.title));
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
