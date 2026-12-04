"use client";

import { useMemo, useState } from "react";
import { m } from "motion/react";
import type { CardProduct } from "@/lib/shopify";
import ProductCard from "./ProductCard";

type Sort = "featured" | "low" | "high" | "off";

export default function ProductGrid({ products, filters, eagerCount = 4 }:
  { products: CardProduct[]; filters?: { handle: string; title: string }[]; eagerCount?: number }) {
  const [active, setActive] = useState("all");
  const [sort, setSort] = useState<Sort>("featured");

  const list = useMemo(() => {
    let l = active === "all" ? products : products.filter((p) => p.collections.includes(active));
    const off = (p: CardProduct) => (p.compareAt ? (p.compareAt - p.price) / p.compareAt : 0);
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "off") l = [...l].sort((a, b) => off(b) - off(a));
    return [...l].sort((a, b) => Number(b.available) - Number(a.available));
  }, [products, active, sort]);

  return (
    <>
      <div className="toolbar">
        {filters && (
          <div className="chips" role="tablist" aria-label="Filter by category">
            {[{ handle: "all", title: "All" }, ...filters].map((f) => (
              <button key={f.handle} role="tab" aria-selected={active === f.handle}
                className={`chip ${active === f.handle ? "on" : ""}`} onClick={() => setActive(f.handle)}>
                {active === f.handle && <m.span layoutId="chip-bg" className="chip-bg"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <span>{f.title}</span>
              </button>
            ))}
          </div>
        )}
        <label className="sort">
          <span className="sr-only">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="featured">Featured</option>
            <option value="low">Price: low → high</option>
            <option value="high">Price: high → low</option>
            <option value="off">Biggest discount</option>
          </select>
        </label>
      </div>
      <p className="muted small count">{list.length} products</p>
      <div className="grid" key={active + sort}>
        {list.map((p, i) => <ProductCard key={p.handle} p={p} index={i} eager={i < eagerCount} />)}
      </div>
    </>
  );
}
