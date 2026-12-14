const api = process.env.AFFILIATE_API_URL || "https://gild-affiliate-api-ue4a.onrender.com";
export function affiliateFetch(path: string, headers?: Headers) {
  return fetch(new URL(path, api), { headers, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(20000) });
}
export async function proxyAffiliate(request: Request, path: string) {
  const headers = new Headers();
  const cookie = request.headers.get("cookie")?.match(/(?:^|;\s*)(__Host-smartcedi_ref=[a-f0-9]{32})(?:;|$)/i)?.[1];
  if (cookie) headers.set("cookie", cookie);
  try {
    const upstream = await affiliateFetch(path, headers);
    const response = new Headers({ "Cache-Control": "private, no-store" });
    for (const key of ["location", "content-type"]) {
      const value = upstream.headers.get(key);
      if (value) response.set(key, value);
    }
    for (const value of upstream.headers.getSetCookie()) response.append("Set-Cookie", value);
    return new Response(upstream.body, { status: upstream.status, headers: response });
  } catch {
    return new Response("Smart Cedi is temporarily unavailable. Please try again shortly.", {
      status: 503, headers: { "Cache-Control": "no-store" },
    });
  }
}
