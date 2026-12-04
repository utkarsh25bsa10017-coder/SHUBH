"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/shopify";
import { money, pctOff } from "@/lib/format";
import { useCart } from "@/lib/cart";
import { TIERS, TRUST, tierFor } from "@/lib/site";
import Gallery from "./Gallery";
import Icon from "./Icon";

export default function ProductView({ product, children }: { product: Product; children?: React.ReactNode }) {
  const { add, buyNow: goCheckout } = useCart();
  const [buying, setBuying] = useState(false);
  const firstAvail = product.variants.find((v) => v.available) ?? product.variants[0];
  const [selected, setSelected] = useState<string[]>(firstAvail?.options ?? []);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [added, setAdded] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);

  const variant = useMemo(
    () => product.variants.find((v) => v.options.every((o, i) => o === selected[i])) ?? firstAvail,
    [product.variants, selected, firstAvail],
  );
  const price = variant?.price ?? product.price;
  const compareAt = variant?.compareAt ?? null;
  const off = pctOff(price, compareAt);
  const tier = tierFor(qty);
  const lineTotal = price * qty;
  const lineDiscounted = Math.round(lineTotal * (1 - tier.off / 100));
  const soldOut = !variant?.available;

  // Jump gallery to the variant's image only when the customer picks a different variant
  // (not on first load, so the main product photo always shows first).
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (!variant?.image) return;
    const i = product.images.findIndex((im) => im.src.split("?")[0] === variant.image!.split("?")[0]);
    if (i >= 0) setImg(i);
  }, [variant, product.images]);

  // Show mobile sticky buy bar once the main buttons scroll out of view.
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const addToCart = (q = qty) => {
    if (!variant) return;
    add({
      variantId: variant.id, handle: product.handle, title: product.title,
      variantTitle: product.variants.length > 1 ? variant.title : undefined,
      price: variant.price, compareAt: variant.compareAt,
      image: variant.image ?? product.images[0]?.src ?? null,
    }, q);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };
  const buyNow = (q = qty) => {
    if (!variant || buying) return;
    setBuying(true);
    goCheckout(variant.id, q).catch(() => setBuying(false));
  };

  return (
    <div className="pdp">
      <div className="pdp-media">
        <Gallery images={product.images} index={img} setIndex={(i) => setImg(i)} title={product.title} />
      </div>

      <div className="pdp-info">
        <div className="enter">
          <h1 className="pdp-title">{product.title}</h1>

          {/* ── Pricing ── */}
          <div className="pdp-price" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span key={lineDiscounted} className="now"
                initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.25 }}>
                {money(qty > 1 ? lineDiscounted : price)}
              </m.span>
            </AnimatePresence>
            {qty > 1 && tier.off > 0 && <s>{money(lineTotal)}</s>}
            {qty === 1 && compareAt && <s>{money(compareAt)}</s>}
            {qty === 1 && off > 0 && <span className="save-pill">Save {off}%</span>}
            {qty > 1 && tier.off > 0 && <span className="save-pill">Bundle −{tier.off}%</span>}
          </div>
          <p className="muted small">
            {qty > 1 ? `${qty} × ${money(price)} · ` : ""}Shipping calculated at checkout.
          </p>
        </div>

        {/* ── Variants ── */}
        {product.options.map((opt, oi) => (
          <fieldset key={opt.name} className="opt">
            <legend>{opt.name}: <b>{selected[oi]}</b></legend>
            <div className="opt-values">
              {opt.values.map((val) => {
                const exists = product.variants.some(
                  (v) => v.available && v.options[oi] === val &&
                    v.options.every((o, i) => i === oi || o === selected[i]));
                return (
                  <button key={val} type="button"
                    className={`opt-btn ${selected[oi] === val ? "on" : ""} ${exists ? "" : "na"}`}
                    aria-pressed={selected[oi] === val}
                    onClick={() => setSelected((s) => s.map((x, i) => (i === oi ? val : x)))}>
                    {val}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        {/* ── Quantity + CTA ── */}
        <div className="cta-row" ref={ctaRef}>
          <div className="qty" aria-label="Quantity">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"><Icon name="minus" size={16} /></button>
            <span>{qty}</span>
            <button onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="Increase quantity"><Icon name="plus" size={16} /></button>
          </div>
          <m.button className="btn btn-outline grow" whileTap={{ scale: 0.97 }}
            onClick={() => addToCart()} disabled={soldOut}>
            <AnimatePresence mode="wait" initial={false}>
              <m.span key={added ? "a" : "b"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="btn-inner">
                {added ? <><Icon name="check" size={18} /> Added</> : soldOut ? "Sold out" : `Add${qty > 1 ? ` ${qty}` : ""} to cart`}
              </m.span>
            </AnimatePresence>
          </m.button>
        </div>
        <m.button className="btn btn-solid btn-block buy-now" whileTap={{ scale: 0.98 }}
          whileHover={{ y: -2 }} onClick={() => buyNow()} disabled={soldOut || buying}>
          <Icon name="bolt" size={18} /> {buying ? "Opening checkout…" : <>Buy it now{qty > 1 ? ` · ${money(lineDiscounted)}` : ""}</>}
          <span className="shine" aria-hidden="true" />
        </m.button>

        {/* ── Bundle offer cards (directly below Buy Now / Add to Cart) ── */}
        <div className="bundles" role="radiogroup" aria-label="Bundle and save">
          <div className="bundles-head">
            <span className="rule" /><span>Bundle &amp; Save</span><span className="rule" />
          </div>
          {TIERS.map((t, i) => {
            const on = tier.qty === t.qty;
            const full = price * t.qty;
            const final = Math.round(full * (1 - t.off / 100));
            return (
              <m.button key={t.qty} type="button" role="radio" aria-checked={on}
                className={`bundle enter ${on ? "on" : ""}`} onClick={() => setQty(t.qty)}
                style={{ animationDelay: `${0.12 + i * 0.08}s` }}
                whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.985 }}>
                {on && <m.span layoutId="bundle-ring" className="bundle-ring"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                {"badge" in t && <span className="bundle-badge">{t.badge}</span>}
                <span className={`radio ${on ? "on" : ""}`} />
                <span className="bundle-text">
                  <b>{t.label}</b>
                  <span className="muted small">{t.off ? `${money(final / t.qty)} each · ${t.note}` : t.note}</span>
                </span>
                <span className="bundle-price">
                  <b>{money(final)}</b>
                  {t.off > 0 && <s>{money(full)}</s>}
                </span>
              </m.button>
            );
          })}
          <p className="muted small bundles-note">
            <Icon name="tag" size={14} /> Discount applies automatically at checkout — mix &amp; match any products.
          </p>
        </div>

        {/* ── Trust ── */}
        <ul className="trust">
          {TRUST.map((t) => (
            <li key={t.title}><Icon name={t.icon} size={22} /><span><b>{t.title}</b><span className="muted small">{t.text}</span></span></li>
          ))}
        </ul>

        {children}
      </div>

      {/* ── Mobile sticky buy bar ── */}
      <AnimatePresence>
        {showBar && !soldOut && (
          <m.div className="sticky-bar" initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "110%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}>
            <div>
              <b>{money(qty > 1 ? lineDiscounted : price)}</b>
              <span className="muted small">{qty > 1 ? `${qty} items · −${tier.off}%` : product.title}</span>
            </div>
            <button className="btn btn-outline" onClick={() => addToCart()} aria-label="Add to cart"><Icon name="bag" size={18} /></button>
            <button className="btn btn-solid" onClick={() => buyNow()} disabled={buying}>{buying ? "…" : "Buy now"}</button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
