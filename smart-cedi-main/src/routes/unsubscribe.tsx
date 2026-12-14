import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { unsubscribeEmail } from "@/lib/business/functions";

export const Route = createFileRoute("/unsubscribe")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  head: () => ({
    meta: [{ title: "Unsubscribe — Smart Cedi" }, { name: "robots", content: "noindex" }],
  }),
  component: UnsubscribePage,
});

function UnsubscribePage() {
  const { token } = Route.useSearch();
  const [status, setStatus] = useState<"idle" | "working" | "done" | "missing">("idle");

  async function onSubmit() {
    if (!token) {
      setStatus("missing");
      return;
    }
    setStatus("working");
    const result = await unsubscribeEmail({ data: { token } });
    setStatus(result.ok ? "done" : "missing");
  }

  return (
    <PageShell>
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="font-display text-4xl">Unsubscribe</h1>
        <p className="mt-4 text-sm text-muted">
          This stops Smart Cedi marketing email for the address attached to this link. It does not delete a Payhip
          order.
        </p>
        {status === "done" ? (
          <p className="mt-6 text-sm text-ivory">You are unsubscribed.</p>
        ) : (
          <>
            <button
              type="button"
              onClick={() => void onSubmit()}
              disabled={status === "working"}
              className="mt-6 inline-flex min-h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-on-gold"
            >
              {status === "working" ? "Saving…" : "Unsubscribe"}
            </button>
            {status === "missing" ? (
              <p className="mt-4 text-sm text-muted">That link is missing or already used.</p>
            ) : null}
          </>
        )}
      </main>
    </PageShell>
  );
}
