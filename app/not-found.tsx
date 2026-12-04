import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section container center">
      <h1 className="section-title">Page not found</h1>
      <p className="muted">This product may have sold out or moved.</p>
      <p><Link href="/#shop" className="btn btn-solid">Browse all products</Link></p>
    </section>
  );
}
