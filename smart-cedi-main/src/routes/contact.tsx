import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { CONTACT_CATEGORIES } from "@/data/business";
import { SITE, SOCIALS } from "@/data/site";
import { submitInquiry } from "@/lib/business/functions";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Smart Cedi" },
      {
        name: "description",
        content: "Contact Smart Cedi at Smartcedishop@gmail.com.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <PageShell>
      <header className="mx-auto max-w-3xl px-5 py-14">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Contact</p>
        <h1 className="mt-3 font-display text-5xl">Write to Smart Cedi</h1>
        <p className="mt-4 text-muted">
          For a missing download, a question about which tracker matches your university, or anything about an order,
          use the official email. Purchases themselves are completed on Payhip.
        </p>
      </header>

      <section className="mx-auto max-w-3xl px-5 pb-8">
        <a
          href={SITE.emailHref}
          className="inline-flex min-h-14 max-w-full items-center rounded-lg border border-line-gold bg-surface px-5 font-display text-xl break-all text-gold-bright sm:text-3xl"
        >
          {SITE.email}
        </a>
        <p className="mt-3 text-sm text-muted">Tap the address to open your email app.</p>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <h2 className="font-display text-2xl">Send a message</h2>
          <p className="mt-3 text-sm text-muted">
            The message is stored for Smart Cedi. It is not emailed to the inbox until a mail provider is connected, so
            the address above is still the direct way to write.
          </p>
          <ContactForm />
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <h2 className="font-display text-2xl">Follow Smart Cedi</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {SOCIALS.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-14 items-center justify-between rounded-lg border border-line px-4 text-ivory hover:border-line-gold"
                >
                  <span className="font-semibold">{social.label}</span>
                  <span className="text-sm text-muted">Official</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PageShell>
  );
}

function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [delivery, setDelivery] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("saving");
    const result = await submitInquiry({ data: { name, email, category, message } });
    if (!result.ok) {
      setStatus("error");
      setError("error" in result ? result.error : "Could not store that message.");
      return;
    }
    setDelivery(result.delivery);
    setStatus("done");
  }

  if (status === "done") {
    return (
      <p className="mt-6 text-sm text-ivory">
        {delivery === "sent"
          ? `Stored, and a notice was sent to ${SITE.email}.`
          : delivery === "send_failed"
            ? `Stored. The mail provider did not accept the notice. You can still write to ${SITE.email}.`
            : `Stored. It has not been emailed, because no mail provider is connected. You can still write directly to ${SITE.email}.`}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className="block text-sm">
        <span className="text-muted">Name, if you want to leave it</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-1 w-full rounded-md border border-line bg-ink px-3 py-3"
          autoComplete="name"
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1 w-full rounded-md border border-line bg-ink px-3 py-3"
          autoComplete="email"
        />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Subject</span>
        <select
          required
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="mt-1 w-full rounded-md border border-line bg-ink px-3 py-3"
        >
          <option value="">Choose one</option>
          {CONTACT_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="text-muted">Message</span>
        <textarea
          required
          minLength={8}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="mt-1 min-h-32 w-full rounded-md border border-line bg-ink px-3 py-3"
        />
      </label>
      <button
        type="submit"
        disabled={status === "saving"}
        className="inline-flex min-h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-on-gold"
      >
        {status === "saving" ? "Saving…" : "Send message"}
      </button>
      {status === "error" ? <p className="text-sm text-gold-bright">{error}</p> : null}
    </form>
  );
}
