import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/ref/$")({
  server: { handlers: {
    GET: async ({ request, params }) => {
      const parts = (params._splat ?? "").split("/");
      if (parts.length > 2 || parts.some((part) => !/^[a-z0-9-]+$/i.test(part))) {
        return new Response("Referral not found", { status: 404 });
      }
      const campaign = new URL(request.url).searchParams.get("utm_campaign");
      const query = campaign ? "?" + new URLSearchParams({ utm_campaign: campaign }) : "";
      const { proxyAffiliate } = await import("@/lib/affiliate.server");
      return proxyAffiliate(request, "/ref/" + parts.join("/") + query);
    },
  } },
});
