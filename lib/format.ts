const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const money = (n: number) => inr.format(Math.round(n));

/** Shopify CDN resize: appends width=… (CDN also serves WebP/AVIF automatically). */
export function imgUrl(src: string, width: number) {
  if (!src) return src;
  const sep = src.includes("?") ? "&" : "?";
  return `${src}${sep}width=${width}`;
}

export function srcSet(src: string, widths: number[]) {
  return widths.map((w) => `${imgUrl(src, w)} ${w}w`).join(", ");
}

export const pctOff = (price: number, compareAt: number | null) =>
  compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
