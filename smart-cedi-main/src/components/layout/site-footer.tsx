import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/logo";
import { NAV, SITE, SOCIALS } from "@/data/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-ink-soft">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3">
            <Logo className="h-12 w-12" />
            <span className="font-display text-lg">Smart Cedi</span>
          </div>
          <p className="mt-4 text-sm text-muted">{SITE.tagline}</p>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Explore</p>
          <ul className="mt-4 space-y-2">
            {NAV.map((item) => (
              <li key={"href" in item ? item.href : item.to}>
                {"href" in item ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-ivory hover:text-gold-bright"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link to={item.to} className="text-sm text-ivory hover:text-gold-bright">
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Follow Smart Cedi</p>
          <ul className="mt-4 space-y-2">
            {SOCIALS.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-ivory hover:text-gold-bright"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Contact</p>
          <a href={SITE.emailHref} className="mt-4 inline-flex min-h-11 items-center text-sm text-ivory underline decoration-gold underline-offset-4">
            {SITE.email}
          </a>
          <p className="mt-3 text-sm text-muted">Purchases are completed on Payhip.</p>
          <Link to="/privacy" className="mt-2 inline-flex min-h-11 items-center text-sm text-ivory hover:text-gold-bright">
            Privacy
          </Link>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-4 text-xs text-muted">
          © {new Date().getFullYear()} Smart Cedi. For Ghanaian university students.
        </p>
      </div>
    </footer>
  );
}
