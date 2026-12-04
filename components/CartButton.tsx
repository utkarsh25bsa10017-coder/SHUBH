"use client";

import { AnimatePresence, m } from "motion/react";
import { useCart } from "@/lib/cart";
import Icon from "./Icon";

export default function CartButton() {
  const { count, setOpen, bump } = useCart();
  return (
    <m.button key={bump} className="icon-btn cart-btn" onClick={() => setOpen(true)}
      aria-label={`Open cart, ${count} items`}
      animate={bump ? { scale: [1, 1.25, 1] } : undefined} transition={{ duration: 0.35 }}>
      <Icon name="bag" size={22} />
      <AnimatePresence>
        {count > 0 && (
          <m.span className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{count}</m.span>
        )}
      </AnimatePresence>
    </m.button>
  );
}
