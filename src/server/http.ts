import "server-only";

export type ApiErrorCode = "ai_unavailable" | "rate_limited" | "bad_input";

/** Uniform, minimal error responses: a code the UI translates, nothing internal. */
export function apiError(code: ApiErrorCode, status: number): Response {
  return Response.json({ ok: false, error: code }, { status, headers: { "Cache-Control": "no-store" } });
}

export function apiOk<T>(data: T): Response {
  return Response.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
}

export function clientKey(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? request.headers.get("x-real-ip") ?? "local").trim();
}

/** Read a JSON body with a hard size cap, without trusting Content-Length. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown | null> {
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
