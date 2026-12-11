"use client";

import type { PhotoResult, TextResult } from "@/server/ai";

export type { PhotoResult, TextResult };
export type AiCallError = "ai_unavailable" | "rate_limited" | "bad_input" | "network";
export type AiResponse<T> = { ok: true; data: T } | { ok: false; error: AiCallError };

/**
 * Resize a photo in the browser before upload. Re-encoding through a canvas
 * also strips EXIF metadata such as GPS location. Returns the upload image and
 * a small thumbnail that is kept on this device only.
 */
export async function preparePhoto(file: File): Promise<{ upload: string; thumb: string }> {
  const bitmap = await loadBitmap(file);
  const upload = drawScaled(bitmap, 1024, 0.82);
  const thumb = drawScaled(bitmap, 220, 0.7);
  if ("close" in bitmap && typeof bitmap.close === "function") bitmap.close();
  return { upload, thumb };
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Fall through to <img> decoding (older Safari).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawScaled(source: ImageBitmap | HTMLImageElement, maxSide: number, quality: number): string {
  const w = source.width;
  const h = source.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

async function post<T>(url: string, body: unknown): Promise<AiResponse<T>> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50_000);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const json = (await res.json().catch(() => null)) as AiResponse<T> | null;
    if (!json || typeof json !== "object" || !("ok" in json)) return { ok: false, error: "ai_unavailable" };
    return json;
  } catch {
    return { ok: false, error: "network" };
  }
}

export function analyzePhoto(image: string) {
  return post<PhotoResult>("/api/ai/photo", { image });
}

export function understandText(text: string) {
  return post<TextResult>("/api/ai/text", { text });
}

export async function aiStatus(): Promise<boolean> {
  try {
    const res = await fetch("/api/ai/status", { cache: "no-store" });
    const json = (await res.json()) as { ai?: boolean };
    return json.ai === true;
  } catch {
    return false;
  }
}
