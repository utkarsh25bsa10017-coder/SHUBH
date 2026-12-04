# SABKI DUKAN — headless storefront (Next.js + Motion)

A fast storefront for the SABKI DUKAN Shopify store, built to deploy on Vercel.
It uses the same theme as the Shopify store: cream/sand palette, Cormorant + Jost fonts.

- **A landing page for every product** (`/products/[handle]`). Each page is generated ahead of time and refreshes from Shopify every 10 minutes.
- **Product page layout**: gallery on the left; title, pricing, options, quantity, **Add to cart** and **Buy it now** on the right. The **Buy 1 / Buy 2 (save 5%) / Buy 3 (save 10%)** cards sit directly below those buttons. A sticky buy bar appears on mobile.
- **Cart drawer** with a progress bar toward the next bundle tier and an estimate of the discount.
- **Shopify Storefront API**: the catalogue loads with one cached GraphQL query, and the cart is a real Shopify cart that syncs in the background. Checkout uses Shopify's own `checkoutUrl`, so payments, COD, shipping, taxes and abandoned-checkout emails all stay in Shopify. If the API is unreachable, checkout falls back to cart permalinks.
- **Motion** (`motion/react`) animates the cart drawer, offer cards, gallery swipe, hero parallax and scroll reveals. Its feature bundle loads lazily, and content above the fold animates with CSS so it never waits on JavaScript. The site respects the visitor's "reduce motion" setting.
- **Kept lightweight**: images come from Shopify's CDN with responsive `srcset` (WebP/AVIF), and fonts are self-hosted through `next/font`. Product pages, the sitemap, `robots.txt` and Product JSON-LD are all generated ahead of time.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

## Deploy to Vercel

1. Import this GitHub repo on <https://vercel.com/new>. Vercel detects Next.js automatically.
2. Add these environment variables (optional; the defaults already point at the store):
   - `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` = `sabkidukaan-4.myshopify.com`
   - `NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN` = the public Storefront API token from the Headless channel
   - `NEXT_PUBLIC_SITE_URL` = your final domain, e.g. `https://sabkidukan.in`
3. Deploy. New or edited products appear within about 10 minutes, with no redeploy needed.

## Required Shopify setup

### 1. Discounts (required for Buy 2 / Buy 3 pricing)
The site **shows** the bundle prices, but **Shopify applies** them at checkout. Create two automatic discounts in
**Shopify Admin → Discounts → Create discount → Amount off products → Automatic discount**:

| Title            | Value | Applies to   | Minimum requirement      |
|------------------|-------|--------------|--------------------------|
| Buy 2 – Save 5%  | 5%    | All products | Minimum quantity of items: **2** |
| Buy 3 – Save 10% | 10%   | All products | Minimum quantity of items: **3** |

Leave "Combinations" off for product discounts. Shopify then applies the better of the two (10% wins at 3+ items).
If you change the percentages, also change `TIERS` in `lib/site.ts`.

### 2. Fix compare-at prices
On 92 of 94 products, **compare-at price is lower than the selling price**. For example, the price is ₹499 and the compare-at price is ₹280. The site hides any compare-at price that isn't higher than the selling price, so no product shows a strike-through MRP. To show "−X%" sale badges, set compare-at to the real MRP (higher than the price) in Shopify. Bulk edit: Products → select all → Bulk edit → Compare-at price.

### 3. Optional
- Add real descriptions to the 22 products that have none, and to the products whose description only repeats the title. The site hides those empty sections.
- Edit the trust badges and marquee text in `lib/site.ts`. List only promises you actually keep (e.g. add "Cash on Delivery" if it's enabled).

## Project layout

```
app/                 routes (home, products/[handle], collections/[handle], sitemap, robots)
components/          ProductView (buy box + bundle cards), Gallery, CartDrawer, ProductGrid…
lib/shopify.ts       catalogue via Storefront API + cleanup of supplier data
lib/site.ts          copy, offer tiers, trust badges
lib/storefront.ts    Storefront API cart (create / sync / checkoutUrl)
lib/checkout.ts      cart-permalink fallback
```
