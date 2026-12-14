import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Admin sign-in — Smart Cedi" }, { name: "robots", content: "noindex" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <PageShell>
      <main className="mx-auto max-w-md px-5 py-16">
        <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Private</p>
        <h1 className="mt-3 font-display text-4xl">Smart Cedi admin</h1>
        <p className="mt-4 text-sm text-muted">
          Sign in with the Google account for the shop. Other accounts cannot see visitors, subscribers, or messages.
          Students do not need an account to browse or buy.
        </p>
        {authEnabled ? (
          <div className="mt-8 flex flex-col gap-3">
            {GROK_PROVIDERS.map((provider) => (
              <button
                key={provider.providerId}
                type="button"
                onClick={() => signIn(provider.providerId, { callbackURL: "/admin" })}
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-gold px-4 text-sm font-semibold text-on-gold"
              >
                Continue with {provider.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-8 text-sm text-muted">Sign-in is not switched on yet.</p>
        )}
      </main>
    </PageShell>
  );
}
