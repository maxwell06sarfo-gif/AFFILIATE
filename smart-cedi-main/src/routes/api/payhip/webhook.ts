import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/payhip/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handlePayhipWebhook } = await import("@/lib/business/payhip.server");
        return handlePayhipWebhook(request);
      },
    },
  },
});
