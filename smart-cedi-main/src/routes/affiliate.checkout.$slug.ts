import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/affiliate/checkout/$slug")({
  server: { handlers: {
    GET: async ({ request, params }) => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.slug)) {
        return new Response("Product not found", { status: 404 });
      }
      const { proxyAffiliate } = await import("@/lib/affiliate.server");
      return proxyAffiliate(request, "/affiliate/checkout/" + params.slug);
    },
  } },
});
