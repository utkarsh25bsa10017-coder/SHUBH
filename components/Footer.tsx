import Link from "next/link";
import { POLICY_LINKS, SITE } from "@/lib/site";
import type { Collection } from "@/lib/shopify";

export default function Footer({ collections }: { collections: Collection[] }) {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <p className="logo">{SITE.name}</p>
          <p className="muted">{SITE.tagline}</p>
        </div>
        <div>
          <h3>Shop</h3>
          <ul>
            <li><Link href="/#shop">Shop All</Link></li>
            {collections.map((c) => <li key={c.handle}><Link href={`/collections/${c.handle}`}>{c.title}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3>Help</h3>
          <ul>{POLICY_LINKS.map((l) => <li key={l.href}><a href={l.href} rel="nofollow">{l.label}</a></li>)}</ul>
        </div>
      </div>
      <p className="container muted small copyright">© {new Date().getFullYear()} {SITE.name}</p>
    </footer>
  );
}
