"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { nextTier, tierFor } from "./site";

export type CartLine = {
  variantId: string;
  handle: string;
  title: string;
  variantTitle?: string;
  price: number;
  compareAt: number | null;
  image: string | null;
  qty: number;
};

type CartCtx = {
  lines: CartLine[];
  open: boolean;
  setOpen: (o: boolean) => void;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  count: number;
  subtotal: number;
  discount: number;
  total: number;
  tierOff: number;
  next: ReturnType<typeof nextTier>;
  bump: number;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "sd-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, loaded]);

  const add = useCallback((line: Omit<CartLine, "qty">, qty = 1) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.variantId === line.variantId);
      if (i === -1) return [...prev, { ...line, qty }];
      const copy = [...prev];
      copy[i] = { ...copy[i], qty: copy[i].qty + qty };
      return copy;
    });
    setBump((b) => b + 1);
    setOpen(true);
  }, []);

  const setQty = useCallback((variantId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) => (l.variantId === variantId ? { ...l, qty } : l)),
    );
  }, []);

  const remove = useCallback(
    (variantId: string) => setLines((prev) => prev.filter((l) => l.variantId !== variantId)),
    [],
  );

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
    const tierOff = tierFor(count).off;
    const discount = Math.round((subtotal * tierOff) / 100);
    return {
      lines, open, setOpen, add, setQty, remove, count, subtotal, discount,
      total: subtotal - discount, tierOff, next: nextTier(count), bump,
    };
  }, [lines, open, add, setQty, remove, bump]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside <CartProvider>");
  return c;
}
