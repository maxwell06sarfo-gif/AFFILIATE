const SHOP_INBOX = "smartcedishop@gmail.com";

/** Shop-inbox notices only. This does not email customers or send marketing. */
export async function deliverAdminNotice(
  subject: string,
  text: string,
): Promise<"sent" | "stored_only" | "send_failed"> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return "stored_only";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [SHOP_INBOX],
        subject: subject.slice(0, 180),
        text: text.slice(0, 8000),
      }),
    });
    return response.ok ? "sent" : "send_failed";
  } catch {
    return "send_failed";
  }
}
