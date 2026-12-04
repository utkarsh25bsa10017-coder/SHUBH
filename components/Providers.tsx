"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import { CartProvider } from "@/lib/cart";
import CartDrawer from "./CartDrawer";

const loadFeatures = () => import("@/lib/motion-features").then((m) => m.default);

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      {/* Respects the OS "reduce motion" setting automatically */}
      <MotionConfig reducedMotion="user">
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
