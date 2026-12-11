import type { MaterialId } from "./materials";
import type { AreaId } from "./areas";

export type Lang = "en" | "bn";
export type Role = "household" | "collector";

export type SlotId = "s09" | "s11" | "s15" | "s17";
export type DayId = "today" | "tomorrow";

/** One line of a pickup listing. kg values are what the household confirmed. */
export interface ListingItem {
  id: string;
  material: MaterialId;
  label?: string;
  /** What the AI saw or read that supports this item (shown as its reason). */
  seen?: string;
  /** The AI's confidence in this item's weight. */
  confidence?: "low" | "medium" | "high";
  kgMin: number;
  kgMax: number;
}

export type EstimateSource = "photo" | "voice" | "text" | "manual";

/** What the AI originally suggested, before the household edited it. */
export interface AiEstimate {
  source: EstimateSource;
  /** Per-material midpoint kg the AI suggested (after calibration). */
  kgByMaterial: Partial<Record<MaterialId, number>>;
  /** Per-material midpoint kg before calibration was applied. */
  rawKgByMaterial: Partial<Record<MaterialId, number>>;
  confidence: "low" | "medium" | "high";
  /** True when this estimate was produced by the AI model (not the offline parser). */
  byModel: boolean;
}

export type RequestStatus = "open" | "accepted" | "completed" | "cancelled";

export interface VerifiedLine {
  material: MaterialId;
  kg: number;
  ratePerKg: number;
}

export interface PickupRequest {
  id: string;
  householdId: string;
  area: AreaId;
  addressNote: string;
  day: DayId;
  slot: SlotId;
  items: ListingItem[];
  estimate?: AiEstimate;
  thumbnail?: string;
  status: RequestStatus;
  collectorId?: string;
  createdAt: number;
  acceptedAt?: number;
  completedAt?: number;
  verified?: VerifiedLine[];
  receiptConfirmed?: boolean;
  disputed?: boolean;
  /** Seeded sample data (true) or created live on this device (false). */
  sample: boolean;
}

export interface Household {
  id: string;
  name: string;
  area: AreaId;
}

export interface Collector {
  id: string;
  name: string;
  base: AreaId;
  buys: MaterialId[];
  slots: SlotId[];
  rating: number;
  phoneHint: string;
}
