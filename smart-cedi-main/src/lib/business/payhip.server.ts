import { createHash, timingSafeEqual } from "node:crypto";

export function payhipSignatureMatches(apiKey: string, signature: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHash("sha256").update(apiKey).digest("hex");
  const left = Buffer.from(expected);
  const right = Buffer.from(signature.toLowerCase());
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function clean(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

function centsOf(value: unknown): number | null {
  const number = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isFinite(number)) return null;
  return Math.round(number);
}

function quantityOf(value: unknown): number {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return 1;
  return Math.min(Math.round(number), 1000);
}

type Line = { name: string | null; key: string; link: string | null; quantity: number };

function linesFrom(items: unknown): Line[] {
  if (!Array.isArray(items) || items.length === 0) {
    return [{ name: null, key: "transaction", link: null, quantity: 1 }];
  }
  return items.slice(0, 30).map((item, index) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const name = clean(row.product_name, 180) || null;
    const link = clean(row.product_permalink, 240) || null;
    const key = clean(row.product_key, 80) || link || name || `item-${index + 1}`;
    return { name, key: key.slice(0, 120), link, quantity: quantityOf(row.quantity) };
  });
}

export async function handlePayhipWebhook(request: Request) {
  const apiKey = process.env.PAYHIP_API_KEY;
  if (!apiKey) {
    return Response.json(
      { ok: false, error: "Payhip API key is not configured. No order was stored." },
      { status: 503 },
    );
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const signature = typeof body.signature === "string" ? body.signature : "";
  if (!payhipSignatureMatches(apiKey, signature)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  if (body.type !== "paid" || typeof body.id !== "string" || !body.id.trim()) {
    return Response.json({ ok: true, stored: false });
  }

  const payhipId = body.id.trim().slice(0, 80);
  const lines = linesFrom(body.items);
  const first = lines[0];
  const purchasedAt =
    typeof body.date === "number" && Number.isFinite(body.date) ? new Date(body.date * 1000).toISOString() : null;
  const { getSql } = await import("@/lib/db");
  const db = await getSql();
  const inserted = await db<{ payhip_id: string }>`
    insert into orders (
      id, payhip_id, email, currency, amount_cents, product_name, product_permalink, purchased_at
    ) values (
      ${crypto.randomUUID()},
      ${payhipId},
      ${clean(body.email, 180).toLowerCase() || null},
      ${clean(body.currency, 8) || null},
      ${centsOf(body.price)},
      ${first?.name ?? null},
      ${first?.link ?? null},
      ${purchasedAt}
    )
    on conflict (payhip_id) do nothing
    returning payhip_id
  `;
  for (const line of lines) {
    await db`
      insert into order_items (id, payhip_id, product_name, product_key, product_permalink, quantity)
      values (
        ${crypto.randomUUID()},
        ${payhipId},
        ${line.name},
        ${line.key},
        ${line.link},
        ${line.quantity}
      )
      on conflict (payhip_id, product_key) do nothing
    `;
  }
  if (inserted.length === 0) return Response.json({ ok: true, stored: false, duplicate: true });

  const amount = centsOf(body.price);
  const money = amount === null ? "unknown" : `${clean(body.currency, 8) || ""} ${(amount / 100).toFixed(2)}`.trim();
  const { deliverAdminNotice } = await import("@/lib/business/mail.server");
  const delivery = await deliverAdminNotice(
    "Smart Cedi Payhip sale",
    [
      `Purchase: ${payhipId}`,
      `Products: ${lines.map((line) => `${line.name ?? "Unnamed"} × ${line.quantity}`).join(", ")}`,
      `Amount: ${money}`,
      `Customer email: ${clean(body.email, 180) || "not provided"}`,
      `Time: ${purchasedAt ?? new Date().toISOString()}`,
    ].join("\n"),
  );
  await db`
    insert into notification_log (id, kind, summary, delivery_status)
    values (${crypto.randomUUID()}, ${"order"}, ${"Verified Payhip purchase stored"}, ${delivery})
  `;
  return Response.json({ ok: true, stored: true });
}
