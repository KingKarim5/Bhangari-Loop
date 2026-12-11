import type { SlotId } from "./types";

export const SLOT_IDS: SlotId[] = ["s09", "s11", "s15", "s17"];

export const SLOTS: Record<SlotId, { en: string; bn: string; start: number }> = {
  s09: { en: "9–11 AM", bn: "সকাল ৯–১১টা", start: 9 },
  s11: { en: "11 AM–1 PM", bn: "সকাল ১১–দুপুর ১টা", start: 11 },
  s15: { en: "3–5 PM", bn: "বিকেল ৩–৫টা", start: 15 },
  s17: { en: "5–7 PM", bn: "বিকেল ৫–সন্ধ্যা ৭টা", start: 17 },
};

export function isSlotId(v: unknown): v is SlotId {
  return typeof v === "string" && (SLOT_IDS as string[]).includes(v);
}
