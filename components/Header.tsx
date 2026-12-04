import Link from "next/link";
import { SITE } from "@/lib/site";
import CartButton from "./CartButton";

export default function Header() {
  const msg = `${SITE.tagline}  ·  Buy 2 → Save 5%  ·  Buy 3 → Save 10%  ·  Mix & match any products  ·  `;
  return (
    <>
      <div className="announce" aria-label="Offers">
        <div className="marquee"><span>{msg.repeat(3)}</span><span aria-hidden="true">{msg.repeat(3)}</span></div>
      </div>
      <header className="site-header">
        <div className="container header-row">
          <nav className="nav" aria-label="Main">
            <Link href="/">Home</Link>
            <Link href="/#shop">Shop All</Link>
            <Link href="/#categories">Categories</Link>
          </nav>
          <Link href="/" className="logo">{SITE.name}</Link>
          <div className="header-actions"><CartButton /></div>
        </div>
      </header>
    </>
  );
}
