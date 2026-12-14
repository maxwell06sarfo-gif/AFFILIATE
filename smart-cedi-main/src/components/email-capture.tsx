import { useState, type FormEvent } from "react";
import { INTERESTS } from "@/data/business";
import { subscribeEmail } from "@/lib/business/functions";

export function EmailCapture({ source, compact = false }: { source: string; compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("saving");
    const result = await subscribeEmail({ data: { email, consent, interests, source } });
    if (!result.ok) {
      setStatus("error");
      setError("error" in result ? result.error : "Could not save that email.");
      return;
    }
    setStatus("done");
    window.localStorage.setItem("sc-subscribed", "1");
  }

  if (status === "done") {
    return <p className="text-sm text-ivory">You are on the list. You can unsubscribe from any Smart Cedi email.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {!compact ? (
        <p className="text-sm text-muted">
          Useful money and university planning notes for Ghanaian students. No account is required to browse.
        </p>
      ) : null}
      <label className="block text-sm">
        <span className="text-muted">Email address</span>
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1 w-full rounded-md border border-line bg-ink px-3 py-3 text-ivory"
          autoComplete="email"
        />
      </label>
      {!compact ? (
        <fieldset>
          <legend className="text-sm text-muted">Interests, if you want them</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTERESTS.map((interest) => (
              <label key={interest} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-3 text-sm">
                <input
                  type="checkbox"
                  checked={interests.includes(interest)}
                  onChange={(event) =>
                    setInterests((current) =>
                      event.target.checked ? [...current, interest] : current.filter((item) => item !== interest),
                    )
                  }
                />
                {interest}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <label className="flex items-start gap-2 text-sm text-muted">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required className="mt-1" />
        <span>I agree to receive Smart Cedi updates by email. I can unsubscribe at any time.</span>
      </label>
      <button
        type="submit"
        disabled={status === "saving"}
        className="inline-flex min-h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-on-gold"
      >
        {status === "saving" ? "Saving…" : "Get started"}
      </button>
      {status === "error" ? <p className="text-sm text-gold-bright">{error}</p> : null}
    </form>
  );
}
