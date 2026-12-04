"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { nextTier, tierFor } from "./site";
import { checkoutUrl as permalink } from "./checkout";
import { createCart, getCart, syncCart, type ShopCart } from "./storefront";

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
  checkout: () => Promise<void>;
  buyNow: (variantId: string, qty: number) => Promise<void>;
  count: number;
  subtotal: number;
  discount: number;
  /** true when the discount figure comes from Shopify's cart (not an estimate). */
  discountConfirmed: boolean;
  total: number;
  tierOff: number;
  next: ReturnType<typeof nextTier>;
  bump: number;
  syncing: boolean;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "sd-cart-v1";
const ID_KEY = "sd-cart-id";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [shop, setShop] = useState<ShopCart | null>(null);
  const [syncing, setSyncing] = useState(false);

  const shopRef = useRef<ShopCart | null>(null);
  const linesRef = useRef<CartLine[]>([]);
  const queue = useRef<Promise<ShopCart | null>>(Promise.resolve(null));
  const dirty = useRef(false);
  linesRef.current = lines;

  // ── Load local cart, then reconcile with the Shopify cart (it's the source of truth). ──
  useEffect(() => {
    let local: CartLine[] = [];
    try { local = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
    setLines(local);
    setLoaded(true);
    const id = localStorage.getItem(ID_KEY);
    if (!id) return;
    getCart(id)
      .then((c) => {
        if (!c) {
          // Cart was checked out (or expired) → start fresh.
          localStorage.removeItem(ID_KEY);
          setLines([]);
          return;
        }
        shopRef.current = c;
        setShop(c);
        const qty = new Map(c.lines.map((l) => [l.variantId, l.qty]));
        setLines((prev) => prev.filter((l) => qty.has(l.variantId)).map((l) => ({ ...l, qty: qty.get(l.variantId)! })));
      })
      .catch(() => {}); // offline / API down → keep local cart, permalink checkout still works
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, loaded]);

  // ── Serialised sync to Shopify ──
  const flush = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (!dirty.current) return shopRef.current;
      dirty.current = false;
      setSyncing(true);
      try {
        const want = linesRef.current.map((l) => ({ variantId: l.variantId, qty: l.qty }));
        let c: ShopCart | null;
        if (!want.length && !shopRef.current) c = null;
        else {
          try {
            c = await syncCart(shopRef.current, want);
          } catch {
            c = want.length ? await createCart(want) : null; // stale cart id → recreate
          }
        }
        shopRef.current = c;
        setShop(c);
        if (c) localStorage.setItem(ID_KEY, c.id);
        return c;
      } catch {
        return null;
      } finally {
        setSyncing(false);
      }
    });
    return queue.current;
  }, []);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scheduleSync = useCallback(() => {
    dirty.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 350);
  }, [flush]);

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
    scheduleSync();
  }, [scheduleSync]);

  const setQty = useCallback((variantId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) => (l.variantId === variantId ? { ...l, qty } : l)),
    );
    scheduleSync();
  }, [scheduleSync]);

  const remove = useCallback((variantId: string) => {
    setLines((prev) => prev.filter((l) => l.variantId !== variantId));
    scheduleSync();
  }, [scheduleSync]);

  const checkout = useCallback(async () => {
    clearTimeout(timer.current);
    const c = await flush();
    const now = linesRef.current;
    const inSync = c && now.every((l) => c.lines.some((x) => x.variantId === l.variantId && x.qty === l.qty));
    window.location.href = inSync ? c.checkoutUrl : permalink(now);
  }, [flush]);

  /** Buy now = a separate one-item cart, so the main cart is left untouched. */
  const buyNow = useCallback(async (variantId: string, qty: number) => {
    try {
      const c = await createCart([{ variantId, qty }]);
      window.location.href = c.checkoutUrl;
    } catch {
      window.location.href = permalink([{ variantId, qty }]);
    }
  }, []);

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
    const tierOff = tierFor(count).off;
    const estimate = Math.round((subtotal * tierOff) / 100);
    // Prefer Shopify's real discount when the synced cart matches what's on screen.
    const synced = !!shop && !syncing && shop.lines.reduce((s, l) => s + l.qty, 0) === count;
    const confirmed = synced && shop!.discount > 0;
    const discount = confirmed ? shop!.discount : estimate;
    return {
      lines, open, setOpen, add, setQty, remove, checkout, buyNow, count, subtotal,
      discount, discountConfirmed: confirmed, total: subtotal - discount, tierOff,
      next: nextTier(count), bump, syncing,
    };
  }, [lines, open, add, setQty, remove, checkout, buyNow, bump, shop, syncing]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside <CartProvider>");
  return c;
}
