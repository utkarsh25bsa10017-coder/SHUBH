import { STORE_DOMAIN } from "./site";

/**
 * Shopify Storefront API (cart). The public access token is designed to be exposed in the browser.
 * Set NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN in Vercel to override.
 */
export const SF_TOKEN =
  process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN || "513f151ec61d532e4151c4144b316131";
const API_VERSION = "2026-10";

export type ShopCart = {
  id: string;
  checkoutUrl: string;
  subtotal: number;
  total: number;
  discount: number;
  lines: { id: string; variantId: string; qty: number }[];
};

const CART = /* GraphQL */ `
  fragment C on Cart {
    id
    checkoutUrl
    cost { subtotalAmount { amount } totalAmount { amount } }
    discountAllocations { discountedAmount { amount } }
    lines(first: 100) {
      nodes {
        id
        quantity
        merchandise { ... on ProductVariant { id } }
        discountAllocations { discountedAmount { amount } }
      }
    }
  }`;

type RawCart = {
  id: string;
  checkoutUrl: string;
  cost: { subtotalAmount: { amount: string }; totalAmount: { amount: string } };
  discountAllocations: { discountedAmount: { amount: string } }[];
  lines: {
    nodes: {
      id: string;
      quantity: number;
      merchandise: { id: string };
      discountAllocations: { discountedAmount: { amount: string } }[];
    }[];
  };
};

const gid = (variantId: string) => `gid://shopify/ProductVariant/${variantId}`;
const fromGid = (id: string) => id.split("/").pop() ?? id;
const sum = (a: { discountedAmount: { amount: string } }[]) =>
  a.reduce((s, d) => s + Number(d.discountedAmount.amount), 0);

function normalize(c: RawCart): ShopCart {
  const lineDiscounts = c.lines.nodes.reduce((s, l) => s + sum(l.discountAllocations), 0);
  return {
    id: c.id,
    checkoutUrl: c.checkoutUrl,
    subtotal: Number(c.cost.subtotalAmount.amount),
    total: Number(c.cost.totalAmount.amount),
    discount: Math.round(lineDiscounts + sum(c.discountAllocations)),
    lines: c.lines.nodes.map((l) => ({ id: l.id, variantId: fromGid(l.merchandise.id), qty: l.quantity })),
  };
}

async function sf<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(`https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": SF_TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Storefront API ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

type Mut = { cart: RawCart | null; userErrors: { message: string }[] };
function unwrap(m: Mut) {
  if (m.userErrors?.length) throw new Error(m.userErrors[0].message);
  if (!m.cart) throw new Error("No cart returned");
  return normalize(m.cart);
}

export async function createCart(lines: { variantId: string; qty: number }[]) {
  const d = await sf<{ cartCreate: Mut }>(
    `mutation($lines: [CartLineInput!]) { cartCreate(input: { lines: $lines }) { cart { ...C } userErrors { message } } } ${CART}`,
    { lines: lines.filter((l) => l.qty > 0).map((l) => ({ merchandiseId: gid(l.variantId), quantity: l.qty })) },
  );
  return unwrap(d.cartCreate);
}

/** Returns null when the cart no longer exists (checked out or expired). */
export async function getCart(id: string) {
  const d = await sf<{ cart: RawCart | null }>(`query($id: ID!) { cart(id: $id) { ...C } } ${CART}`, { id });
  return d.cart ? normalize(d.cart) : null;
}

/** Make the Shopify cart match the local lines with at most 3 mutations. */
export async function syncCart(cart: ShopCart | null, lines: { variantId: string; qty: number }[]) {
  if (!cart) return createCart(lines);
  let current = cart;
  const byVariant = new Map(current.lines.map((l) => [l.variantId, l]));
  const wanted = new Map(lines.filter((l) => l.qty > 0).map((l) => [l.variantId, l.qty]));

  const remove = current.lines.filter((l) => !wanted.has(l.variantId)).map((l) => l.id);
  const update = [...wanted]
    .filter(([v, q]) => byVariant.has(v) && byVariant.get(v)!.qty !== q)
    .map(([v, q]) => ({ id: byVariant.get(v)!.id, quantity: q }));
  const add = [...wanted]
    .filter(([v]) => !byVariant.has(v))
    .map(([v, q]) => ({ merchandiseId: gid(v), quantity: q }));

  if (remove.length) {
    const d = await sf<{ cartLinesRemove: Mut }>(
      `mutation($id: ID!, $ids: [ID!]!) { cartLinesRemove(cartId: $id, lineIds: $ids) { cart { ...C } userErrors { message } } } ${CART}`,
      { id: current.id, ids: remove },
    );
    current = unwrap(d.cartLinesRemove);
  }
  if (update.length) {
    const d = await sf<{ cartLinesUpdate: Mut }>(
      `mutation($id: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $id, lines: $lines) { cart { ...C } userErrors { message } } } ${CART}`,
      { id: current.id, lines: update },
    );
    current = unwrap(d.cartLinesUpdate);
  }
  if (add.length) {
    const d = await sf<{ cartLinesAdd: Mut }>(
      `mutation($id: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $id, lines: $lines) { cart { ...C } userErrors { message } } } ${CART}`,
      { id: current.id, lines: add },
    );
    current = unwrap(d.cartLinesAdd);
  }
  return current;
}
