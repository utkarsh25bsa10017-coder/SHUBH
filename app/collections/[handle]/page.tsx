import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCollections, getProducts, toCard } from "@/lib/shopify";
import ProductGrid from "@/components/ProductGrid";

export const revalidate = 600;
type Props = { params: Promise<{ handle: string }> };

export async function generateStaticParams() {
  return (await getCollections()).map((c) => ({ handle: c.handle }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const c = (await getCollections()).find((x) => x.handle === handle);
  if (!c) return {};
  return {
    title: c.title,
    description: c.description || `Shop ${c.title} at SABKI DUKAN. Buy 2 save 5%, buy 3 save 10%.`,
    alternates: { canonical: `/collections/${c.handle}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { handle } = await params;
  const [collections, products] = await Promise.all([getCollections(), getProducts()]);
  const c = collections.find((x) => x.handle === handle);
  if (!c) notFound();
  const cards = products.filter((p) => p.collections.includes(handle)).map(toCard);

  return (
    <section className="section container">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span aria-current="page">{c.title}</span></nav>
      <h1 className="section-title enter">{c.title}</h1>
      {c.description && <p className="muted center">{c.description}</p>}
      <ProductGrid products={cards} eagerCount={4} />
    </section>
  );
}
