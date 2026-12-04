import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCollections, getProduct, getProducts, toCard } from "@/lib/shopify";
import { imgUrl } from "@/lib/format";
import { SITE, SITE_URL, STORE_DOMAIN } from "@/lib/site";
import ProductView from "@/components/ProductView";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";

export const revalidate = 600;
export const dynamicParams = true;

type Props = { params: Promise<{ handle: string }> };

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const p = await getProduct(handle);
  if (!p) return {};
  const image = p.images[0] ? imgUrl(p.images[0].src, 1200) : undefined;
  return {
    title: p.title,
    description: p.excerpt,
    alternates: { canonical: `/products/${p.handle}` },
    openGraph: { title: p.title, description: p.excerpt, images: image ? [{ url: image }] : undefined, type: "website" },
  };
}

export default async function ProductPage({ params }: Props) {
  const { handle } = await params;
  const [product, all, collections] = await Promise.all([getProduct(handle), getProducts(), getCollections()]);
  if (!product) notFound();

  const col = collections.find((c) => product.collections.includes(c.handle));
  const related = all
    .filter((p) => p.handle !== product.handle && p.available && (!col || p.collections.includes(col.handle)))
    .slice(0, 8)
    .map(toCard);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: product.images.slice(0, 5).map((i) => i.src),
    description: product.excerpt,
    brand: { "@type": "Brand", name: SITE.name },
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      sku: v.id,
      price: v.price.toFixed(2),
      priceCurrency: "INR",
      availability: v.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/products/${product.handle}`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="container crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span>
        {col ? <Link href={`/collections/${col.handle}`}>{col.title}</Link> : <Link href="/#shop">Shop</Link>}
        <span>/</span><span aria-current="page">{product.title}</span>
      </nav>

      <div className="container">
        <ProductView product={product}>
          <div className="details">
            {product.descriptionHtml && (
              <details open>
                <summary>Description</summary>
                <div className="rte" dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />
              </details>
            )}
            <details>
              <summary>Bundle &amp; save offer</summary>
              <div className="rte">
                <p>Buy any 2 items and get <b>5% off</b>. Buy 3 or more and get <b>10% off</b> your products.
                  Mix and match across the whole store — the discount is applied automatically at checkout.</p>
              </div>
            </details>
            <details>
              <summary>Shipping &amp; returns</summary>
              <div className="rte">
                <p>Shipping options and delivery estimates are shown at checkout. You&apos;ll get tracking details by email once your order ships.</p>
                <p>Read our <a href={`https://${STORE_DOMAIN}/policies/shipping-policy`} rel="nofollow">Shipping Policy</a> and <a href={`https://${STORE_DOMAIN}/policies/refund-policy`} rel="nofollow">Refund Policy</a>.</p>
              </div>
            </details>
          </div>
        </ProductView>
      </div>

      {related.length > 0 && (
        <section className="section container">
          <Reveal><h2 className="section-title">You may also like</h2></Reveal>
          <div className="grid">{related.map((p, i) => <ProductCard key={p.handle} p={p} index={i} />)}</div>
        </section>
      )}
    </>
  );
}
