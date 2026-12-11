import { z } from "zod";
import { AiUnavailableError, aiConfigured, analyzePhoto, rateLimited } from "@/server/ai";
import { apiError, apiOk, clientKey, readJson } from "@/server/http";

export const maxDuration = 60;

const Body = z.object({
  // A data URL produced by the in-browser resizer (max ~1024 px JPEG).
  image: z
    .string()
    .max(2_000_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
});

export async function POST(request: Request) {
  if (!aiConfigured()) return apiError("ai_unavailable", 503);
  if (rateLimited(clientKey(request))) return apiError("rate_limited", 429);

  const parsed = Body.safeParse(await readJson(request, 2_100_000));
  if (!parsed.success) return apiError("bad_input", 400);

  const [header, data] = parsed.data.image.split(",");
  const mediaType = header.slice(5, header.indexOf(";")) as "image/jpeg" | "image/png" | "image/webp";

  try {
    // The image is processed in memory only and is not stored on the server.
    return apiOk(await analyzePhoto(data, mediaType));
  } catch (error) {
    if (error instanceof AiUnavailableError) return apiError("ai_unavailable", 503);
    return apiError("ai_unavailable", 503);
  }
}
