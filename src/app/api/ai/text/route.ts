import { z } from "zod";
import { aiConfigured, parseRequestText, rateLimited } from "@/server/ai";
import { apiError, apiOk, clientKey, readJson } from "@/server/http";

export const maxDuration = 60;

const Body = z.object({ text: z.string().trim().min(2).max(500) });

export async function POST(request: Request) {
  if (!aiConfigured()) return apiError("ai_unavailable", 503);
  if (rateLimited(clientKey(request))) return apiError("rate_limited", 429);

  const parsed = Body.safeParse(await readJson(request, 4_000));
  if (!parsed.success) return apiError("bad_input", 400);

  try {
    return apiOk(await parseRequestText(parsed.data.text));
  } catch {
    return apiError("ai_unavailable", 503);
  }
}
