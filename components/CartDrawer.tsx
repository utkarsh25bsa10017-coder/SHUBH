"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { imgUrl, money } from "@/lib/format";
import { TIERS } from "@/lib/site";
import Icon from "./Icon";

export default function CartDrawer() {
  const c = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [going, setGoing] = useState(false);

  useEffect(() => {
    if (!c.open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && c.setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [c.open, c]);

  const maxQty = TIERS[TIERS.length - 1].qty;
  const progress = Math.min(c.count / maxQty, 1);

  return (
    <AnimatePresence>
      {c.open && (
        <>
          <m.div className="scrim" onClick={() => c.setOpen(false)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <m.aside className="drawer" role="dialog" aria-modal="true" aria-label="Your cart"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}>
            <header className="drawer-head">
              <h2>Your Cart <span className="muted">({c.count})</span></h2>
              <button ref={closeRef} className="icon-btn" onClick={() => c.setOpen(false)} aria-label="Close cart">
                <Icon name="close" />
              </button>
            </header>

            <div className="tier-progress">
              <p>
                {c.next
                  ? <>Add <b>{c.next.qty - c.count}</b> more item{c.next.qty - c.count > 1 ? "s" : ""} to save <b>{c.next.off}%</b></>
                  : <>You&apos;re saving <b>{c.tierOff}%</b> on this order</>}
              </p>
              <div className="bar"><m.span animate={{ scaleX: progress }} initial={false}
                transition={{ type: "spring", stiffness: 120, damping: 20 }} /></div>
              <div className="bar-labels">{TIERS.filter(t => t.off).map(t =>
                <span key={t.qty} className={c.count >= t.qty ? "on" : ""}>{t.qty} items · {t.off}% off</span>)}</div>
            </div>

            <div className="drawer-body">
              {c.lines.length === 0 && (
                <div className="empty">
                  <p>Your cart is empty.</p>
                  <Link href="/#shop" className="btn btn-solid" onClick={() => c.setOpen(false)}>Start shopping</Link>
                </div>
              )}
              <AnimatePresence initial={false}>
                {c.lines.map((l) => (
                  <m.div key={l.variantId} className="line" layout
                    initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 40, height: 0, marginBottom: 0, paddingBottom: 0 }}>
                    {l.image && <img src={imgUrl(l.image, 160)} alt="" width={72} height={72} loading="lazy" />}
                    <div className="line-info">
                      <Link href={`/products/${l.handle}`} onClick={() => c.setOpen(false)} className="line-title">{l.title}</Link>
                      {l.variantTitle && <span className="muted small">{l.variantTitle}</span>}
                      <div className="line-row">
                        <div className="qty qty-sm">
                          <button onClick={() => c.setQty(l.variantId, l.qty - 1)} aria-label="Decrease"><Icon name="minus" size={14} /></button>
                          <span>{l.qty}</span>
                          <button onClick={() => c.setQty(l.variantId, l.qty + 1)} aria-label="Increase"><Icon name="plus" size={14} /></button>
                        </div>
                        <b>{money(l.price * l.qty)}</b>
                      </div>
                    </div>
                    <button className="icon-btn remove" onClick={() => c.remove(l.variantId)} aria-label={`Remove ${l.title}`}>
                      <Icon name="close" size={16} />
                    </button>
                  </m.div>
                ))}
              </AnimatePresence>
            </div>

            {c.lines.length > 0 && (
              <footer className="drawer-foot">
                <div className="sum"><span>Subtotal</span><span>{money(c.subtotal)}</span></div>
                {c.discount > 0 && (
                  <div className="sum save"><span>Bundle discount ({c.tierOff}%)</span><span>−{money(c.discount)}</span></div>
                )}
                <div className="sum total"><span>{c.discountConfirmed ? "Total" : "Estimated total"}</span><span>{money(c.total)}</span></div>
                <p className="muted small">{c.discountConfirmed ? "Bundle discount applied by Shopify." : "Bundle discount applied automatically at checkout."} Shipping calculated at checkout.</p>
                <button className="btn btn-solid btn-block" disabled={going}
                  onClick={() => { setGoing(true); c.checkout().catch(() => setGoing(false)); }}>
                  <Icon name="lock" size={18} /> {going ? "Opening checkout…" : "Checkout securely"}
                </button>
              </footer>
            )}
          </m.aside>
        </>
      )}
    </AnimatePresence>
  );
}
