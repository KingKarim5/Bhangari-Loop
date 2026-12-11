import { connection } from "next/server";
import { aiConfigured } from "@/server/ai";

/** Tells the UI whether AI features are switched on. Exposes nothing else. */
export async function GET() {
  await connection();
  return Response.json({ ai: aiConfigured() }, { headers: { "Cache-Control": "no-store" } });
}
