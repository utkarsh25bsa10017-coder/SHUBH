"use client";

import Link from "next/link";
import { m } from "motion/react";
import { useState } from "react";
import type { CardProduct } from "@/lib/shopify";
import { imgUrl, money, pctOff, srcSet } from "@/lib/format";
import { useCart } from "@/lib/cart";
import Icon from "./Icon";

const W = [240, 360, 540, 720];
const SIZES = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px";

export default function ProductCard({ p, eager = false, index = 0 }: { p: CardProduct; eager?: boolean; index?: number }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const off = pctOff(p.price, p.compareAt);

  const quickAdd = () => {
    add({ variantId: p.variantId, handle: p.handle, title: p.title, price: p.price,
      compareAt: p.compareAt, image: p.image?.src ?? null });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <m.article className="card"
      initial={eager ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay: (index % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}>
      <Link href={`/products/${p.handle}`} className="card-media" prefetch={false}>
        {p.image && (
          <img src={imgUrl(p.image.src, 540)} srcSet={srcSet(p.image.src, W)} sizes={SIZES}
            alt={p.image.alt} width={p.image.width} height={p.image.height}
            loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : "auto"} />
        )}
        {p.image2 && (
          <img className="alt" src={imgUrl(p.image2.src, 540)} srcSet={srcSet(p.image2.src, W)} sizes={SIZES}
            alt="" width={p.image2.width} height={p.image2.height} loading="lazy" decoding="async" />
        )}
        {off > 0 && <span className="pill">−{off}%</span>}
        {!p.available && <span className="pill pill-dark">Sold out</span>}
      </Link>
      <div className="card-body">
        <Link href={`/products/${p.handle}`} className="card-title" prefetch={false}>{p.title}</Link>
        <div className="card-foot">
          <p className="price">
            <span>{money(p.price)}</span>
            {p.compareAt && <s>{money(p.compareAt)}</s>}
          </p>
          {p.singleVariant && p.available && (
            <m.button className="quick-add" onClick={quickAdd} whileTap={{ scale: 0.9 }}
              aria-label={`Add ${p.title} to cart`}>
              <Icon name={added ? "check" : "plus"} size={18} />
            </m.button>
          )}
        </div>
      </div>
    </m.article>
  );
}
