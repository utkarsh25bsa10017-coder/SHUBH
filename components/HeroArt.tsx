"use client";

import Link from "next/link";
import { m, useScroll, useTransform } from "motion/react";
import { imgUrl } from "@/lib/format";

export default function HeroArt({ images }: { images: { src: string; alt: string; handle: string }[] }) {
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 600], [0, -60]);
  const y2 = useTransform(scrollY, [0, 600], [0, 40]);
  const y3 = useTransform(scrollY, [0, 600], [0, -20]);
  const ys = [y1, y2, y3];

  return (
    <div className="hero-art" aria-hidden="false">
      {images.map((im, i) => (
        <m.div key={im.handle} className={`float f${i}`} style={{ y: ys[i] }}>
          <Link href={`/products/${im.handle}`} className="float-inner" prefetch={false}>
            <img src={imgUrl(im.src, i === 0 ? 520 : 360)} alt={im.alt} width={i === 0 ? 260 : 180}
              height={i === 0 ? 260 : 180} fetchPriority={i === 0 ? "high" : "auto"} decoding="async" />
          </Link>
        </m.div>
      ))}
      <div className="blob" />
    </div>
  );
}
