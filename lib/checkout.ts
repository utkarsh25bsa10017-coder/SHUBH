import { STORE_DOMAIN } from "./site";

/**
 * Shopify cart permalink → creates a cart with these lines and opens Shopify checkout.
 * Automatic discounts (Buy 2 = 5%, Buy 3 = 10%) are applied by Shopify on that page.
 */
export function checkoutUrl(lines: { variantId: string; qty: number }[]) {
  const items = lines
    .filter((l) => l.qty > 0)
    .map((l) => `${l.variantId}:${l.qty}`)
    .join(",");
  return `https://${STORE_DOMAIN}/cart/${items}`;
}
