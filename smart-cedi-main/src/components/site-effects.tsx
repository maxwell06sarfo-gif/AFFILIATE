import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { getProduct } from "@/data/products";
import { recordEvent } from "@/lib/business/functions";
import { choosePopup, type PopupKind } from "@/lib/business/popups";
import { EmailCapture } from "@/components/email-capture";

function visitorKey() {
  const existing = window.localStorage.getItem("sc-visitor");
  if (existing) return existing;
  const next = crypto.randomUUID();
  window.localStorage.setItem("sc-visitor", next);
  return next;
}

function device() {
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

function campaign() {
  const params = new URLSearchParams(window.location.search);
  return {
    utmSource: params.get("utm_source") ?? "",
    utmMedium: params.get("utm_medium") ?? "",
    utmCampaign: params.get("utm_campaign") ?? "",
  };
}

export function SiteEffects() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [consent, setConsent] = useState<string | null>(null);
  const [popup, setPopup] = useState<PopupKind | null>(null);
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    setConsent(window.localStorage.getItem("sc-consent"));
  }, []);

  useEffect(() => {
    if (consent !== "accepted") return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    const mark = `sc-tracked:${pathname}`;
    const last = Number(window.sessionStorage.getItem(mark) ?? "0");
    if (Date.now() - last < 1500) return;
    window.sessionStorage.setItem(mark, String(Date.now()));
    const key = visitorKey();
    const referrerHost = (() => {
      try {
        return document.referrer ? new URL(document.referrer).host : "";
      } catch {
        return "";
      }
    })();
    const product = pathname.startsWith("/products/") ? pathname.split("/")[2] : "";
    const known = product ? getProduct(product) : undefined;
    void recordEvent({
      data: {
        visitorKey: key,
        eventType: known ? "product_view" : "page_view",
        path: pathname,
        productSlug: known?.slug ?? "",
        referrerHost,
        device: device(),
        ...campaign(),
      },
    });
    if (known) {
      void recordEvent({
        data: {
          visitorKey: key,
          eventType: "page_view",
          path: pathname,
          productSlug: "",
          referrerHost,
          device: device(),
          ...campaign(),
        },
      });
    }
  }, [pathname, consent]);

  useEffect(() => {
    if (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/privacy") ||
      pathname.startsWith("/unsubscribe")
    ) {
      return;
    }
    const started = Date.now();
    const seenPath = window.sessionStorage.getItem("sc-path");
    const views =
      seenPath === pathname
        ? Number(window.sessionStorage.getItem("sc-views") ?? "1")
        : Number(window.sessionStorage.getItem("sc-views") ?? "0") + 1;
    window.sessionStorage.setItem("sc-path", pathname);
    window.sessionStorage.setItem("sc-views", String(views));
    const product = pathname.startsWith("/products/") ? pathname.split("/")[2] : null;
    const known = product && getProduct(product) ? product : null;
    let scrollRatio = 0;
    let exitIntent = false;
    const tick = window.setInterval(() => {
      const next = choosePopup({
        path: pathname,
        now: Date.now(),
        pageViews: views,
        subscribed: window.localStorage.getItem("sc-subscribed") === "1",
        welcomeAt: numberOrNull(window.localStorage.getItem("sc-popup-welcome")),
        emailAt: numberOrNull(window.localStorage.getItem("sc-popup-email")),
        productAt: known ? numberOrNull(window.localStorage.getItem(`sc-popup-product-${known}`)) : null,
        productSlug: known,
        elapsedMs: Date.now() - started,
        scrollRatio,
        exitIntent,
      });
      if (next) {
        setSlug(known);
        setPopup(next);
        window.clearInterval(tick);
      }
    }, 1000);
    const onScroll = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      scrollRatio = height > 0 ? window.scrollY / height : 0;
    };
    const onOut = (event: MouseEvent) => {
      if (event.clientY <= 0) exitIntent = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onOut);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onOut);
    };
  }, [pathname]);

  function dismiss(kind: PopupKind) {
    const key = kind === "product" && slug ? `sc-popup-product-${slug}` : `sc-popup-${kind}`;
    window.localStorage.setItem(key, String(Date.now()));
    setPopup(null);
  }

  const product = slug ? getProduct(slug) : undefined;

  const quiet =
    pathname.startsWith("/admin") || pathname.startsWith("/login") || pathname.startsWith("/unsubscribe");

  return (
    <>
      {consent === null && !quiet ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink p-4">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Smart Cedi can record anonymous page visits so we know which pages help students. No advertising cookies,
              and no name is attached.{" "}
              <Link to="/privacy" className="text-gold-bright underline">
                Privacy
              </Link>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm"
                onClick={() => {
                  window.localStorage.setItem("sc-consent", "declined");
                  setConsent("declined");
                }}
              >
                Decline
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-md bg-gold px-4 text-sm font-semibold text-on-gold"
                onClick={() => {
                  window.localStorage.setItem("sc-consent", "accepted");
                  setConsent("accepted");
                }}
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {popup ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-4 sm:place-items-center">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-lg border border-line bg-ink p-5">
            {popup === "welcome" ? (
              <>
                <h2 className="font-display text-2xl">Welcome to Smart Cedi</h2>
                <p className="mt-2 text-sm text-muted">
                  Tools designed to help Ghanaian university students manage money, plan their semester and build better
                  financial habits.
                </p>
                <Link
                  to="/products"
                  className="mt-4 inline-flex min-h-11 items-center rounded-md bg-gold px-4 text-sm font-semibold text-on-gold"
                  onClick={() => dismiss("welcome")}
                >
                  Explore Smart Cedi
                </Link>
              </>
            ) : null}
            {popup === "email" ? (
              <>
                <h2 className="font-display text-2xl">Stay connected</h2>
                <p className="mt-2 text-sm text-muted">Want useful Smart Cedi resources and updates?</p>
                <div className="mt-4">
                  <EmailCapture source="popup" compact />
                </div>
              </>
            ) : null}
            {popup === "product" && product ? (
              <>
                <h2 className="font-display text-2xl">Still looking?</h2>
                <p className="mt-2 text-sm text-muted">{product.name}</p>
                {product.price ? <p className="mt-1 text-sm font-semibold text-gold-bright">{product.price}</p> : null}
                <Link
                  to="/products/$slug"
                  params={{ slug: product.slug }}
                  className="mt-4 inline-flex min-h-11 items-center rounded-md bg-gold px-4 text-sm font-semibold text-on-gold"
                  onClick={() => dismiss("product")}
                >
                  View {product.name}
                </Link>
              </>
            ) : null}
            <button type="button" className="mt-4 block min-h-11 text-sm text-muted" onClick={() => dismiss(popup)}>
              Not now
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function numberOrNull(value: string | null) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
