"use client";

import { AnimatePresence, m } from "motion/react";
import type { Img } from "@/lib/shopify";
import { imgUrl, srcSet } from "@/lib/format";
import Icon from "./Icon";

const W = [400, 600, 800, 1080];

export default function Gallery({ images, index, setIndex, title }:
  { images: Img[]; index: number; setIndex: (i: number, dir: number) => void; title: string }) {
  const n = images.length;
  const go = (d: number) => setIndex((index + d + n) % n, d);
  const img = images[index];

  return (
    <div className="gallery">
      <div className="gallery-main">
        <AnimatePresence initial={false} mode="popLayout">
          {img && (
            <m.img key={img.src}
              src={imgUrl(img.src, 800)} srcSet={srcSet(img.src, W)}
              sizes="(max-width: 900px) 100vw, 52vw"
              alt={img.alt || title} width={img.width} height={img.height}
              fetchPriority={index === 0 ? "high" : "auto"} decoding="async" draggable={false}
              initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              drag={n > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1);
                else if (info.offset.x > 60) go(-1);
              }}
            />
          )}
        </AnimatePresence>
        {n > 1 && (
          <>
            <button className="g-nav prev" onClick={() => go(-1)} aria-label="Previous image"><Icon name="left" /></button>
            <button className="g-nav next" onClick={() => go(1)} aria-label="Next image"><Icon name="right" /></button>
            <div className="dots" aria-hidden="true">
              {images.map((_, i) => <span key={i} className={i === index ? "on" : ""} />)}
            </div>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="thumbs" role="list">
          {images.map((im, i) => (
            <button key={im.src} role="listitem" className={`thumb ${i === index ? "on" : ""}`}
              onClick={() => setIndex(i, i > index ? 1 : -1)} aria-label={`Show image ${i + 1}`}>
              <img src={imgUrl(im.src, 160)} alt="" width={80} height={80} loading="lazy" decoding="async" />
              {i === index && <m.span layoutId="thumb-ring" className="thumb-ring" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
