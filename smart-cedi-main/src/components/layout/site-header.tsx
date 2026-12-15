import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/logo";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="store-header sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur-md" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        close();
        event.currentTarget.querySelector<HTMLButtonElement>("[aria-controls='mobile-nav']")?.focus();
      }
    }}>
      <div className="store-header-inner">
        <Link to="/" className="store-brand" onClick={close} aria-label="Smart Cedi home">
          <Logo decorative className="size-10 shrink-0" />
          <span>SMART CEDI<small>Money, made clearer.</small></span>
        </Link>
        <nav className="store-desktop-nav" aria-label="Primary">
          <Link to="/" activeOptions={{ exact: true }}>Home</Link>
          <Link to="/products">Shop all</Link>
          <Link to="/" hash="how" activeOptions={{ exact: true, includeHash: true }}>How it works</Link>
          <Link to="/faq">FAQ</Link>
        </nav>
        <div className="store-header-actions">
          <Link to="/products" hash="search-products" className="store-icon-link" aria-label="Find a product" onClick={close}><Search size={18} aria-hidden="true" /></Link>
          <Link to="/products" className="store-button store-header-cta">Browse products</Link>
          <button type="button" className="store-icon-link store-menu-button" aria-expanded={open} aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((value) => !value)}>
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && <nav id="mobile-nav" className="store-mobile-nav" aria-label="Mobile">
        <Link to="/" onClick={close}>Home <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/products" onClick={close}>Shop all products <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/" hash="how" onClick={close}>How it works <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/faq" onClick={close}>Frequently asked questions <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/about" onClick={close}>About Smart Cedi <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/contact" onClick={close}>Contact <ArrowRight size={16} aria-hidden="true" /></Link>
      </nav>}
    </header>
  );
}
