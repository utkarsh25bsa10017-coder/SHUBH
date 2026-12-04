import Link from "next/link";
import { getCollections, getProducts, toCard } from "@/lib/shopify";
import { imgUrl, srcSet } from "@/lib/format";
import { SITE, TIERS } from "@/lib/site";
import ProductGrid from "@/components/ProductGrid";
import Reveal from "@/components/Reveal";
import HeroArt from "@/components/HeroArt";

export const revalidate = 600;

export default async function Home() {
  const [products, collections] = await Promise.all([getProducts(), getCollections()]);
  const cards = products.map(toCard);
  const heroPicks = cards.filter((c) => c.image && c.available).slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow enter">{SITE.name}</p>
            <h1 className="enter" style={{ animationDelay: ".08s" }}>{SITE.heroTitle}</h1>
            <p className="lead enter" style={{ animationDelay: ".16s" }}>{SITE.heroText}</p>
            <div className="hero-cta enter" style={{ animationDelay: ".24s" }}>
              <Link href="#shop" className="btn btn-solid">Shop Now</Link>
              <Link href="#categories" className="btn btn-outline">Explore Categories</Link>
            </div>
          </div>
          <HeroArt images={heroPicks.map((p) => ({ src: p.image!.src, alt: p.title, handle: p.handle }))} />
        </div>
      </section>

      <section className="offer-strip" aria-label="Bundle offers">
        <div className="container offer-grid">
          {TIERS.filter((t) => t.off).map((t, i) => (
            <Reveal key={t.qty} delay={i * 0.08} className="offer">
              <span className="offer-pct">{t.off}%</span>
              <span><b>Buy {t.qty} or more</b><span className="muted small">Save {t.off}% · auto-applied at checkout</span></span>
            </Reveal>
          ))}
          <Reveal delay={0.16} className="offer">
            <span className="offer-pct">∞</span>
            <span><b>Mix &amp; match</b><span className="muted small">Any products count toward your bundle</span></span>
          </Reveal>
        </div>
      </section>

      <section id="categories" className="section container">
        <Reveal><h2 className="section-title">Shop by Category</h2></Reveal>
        <div className="cat-grid">
          {collections.map((c, i) => (
            <Reveal key={c.handle} delay={(i % 4) * 0.06}>
              <Link href={`/collections/${c.handle}`} className="cat" prefetch={false}>
                {c.image && <img src={imgUrl(c.image.src, 480)} srcSet={srcSet(c.image.src, [240, 360, 480, 720])}
                  sizes="(max-width: 640px) 50vw, 25vw" alt="" width={c.image.width} height={c.image.height}
                  loading="lazy" decoding="async" />}
                <span className="cat-label"><b>{c.title}</b><span>{c.count} items →</span></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="shop" className="section container">
        <Reveal><h2 className="section-title">Shopping Made Simple.</h2></Reveal>
        <p className="muted center">Discover useful, practical and exciting finds for every part of your everyday life.</p>
        <ProductGrid products={cards} filters={collections.map(({ handle, title }) => ({ handle, title }))} eagerCount={0} />
      </section>
    </>
  );
}
