"use client";

import { useSyncExternalStore } from "react";
import type { AiEstimate, Lang, ListingItem, PickupRequest, Role, VerifiedLine } from "./types";
import { seedRequests } from "./seed";

/**
 * Prototype data layer. Everything is kept in this browser (localStorage), so
 * the demo works without accounts and a judge can reset it at any time.
 * The action functions below are the single place that changes data, so a real
 * database can replace this file later without touching the screens.
 */

const KEY = "bhangari-loop:v1";
const VERSION = 1;

export interface AppState {
  version: number;
  lang: Lang;
  role: Role;
  householdId: string;
  collectorId: string;
  includeSample: boolean;
  requests: PickupRequest[];
}

function seedState(): AppState {
  return {
    version: VERSION,
    lang: "en",
    role: "household",
    householdId: "h_nusrat",
    collectorId: "c_rafiq",
    includeSample: true,
    requests: seedRequests(),
  };
}

const SERVER_SNAPSHOT = seedState();
let state: AppState = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as AppState;
    if (parsed && parsed.version === VERSION && Array.isArray(parsed.requests)) state = parsed;
  } catch {
    // Corrupt or blocked storage: keep the fresh sample state.
  }
}

function set(update: (s: AppState) => AppState) {
  load();
  state = update(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the app keeps working in memory.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => SERVER_SNAPSHOT,
  );
}

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function patchRequest(id: string, patch: (r: PickupRequest) => PickupRequest) {
  set((s) => ({ ...s, requests: s.requests.map((r) => (r.id === id ? patch(r) : r)) }));
}

export const actions = {
  setLang(lang: Lang) {
    set((s) => ({ ...s, lang }));
  },
  setRole(role: Role) {
    set((s) => ({ ...s, role }));
  },
  setIncludeSample(includeSample: boolean) {
    set((s) => ({ ...s, includeSample }));
  },
  createRequest(input: {
    householdId: string;
    area: PickupRequest["area"];
    addressNote: string;
    day: PickupRequest["day"];
    slot: PickupRequest["slot"];
    items: ListingItem[];
    estimate?: AiEstimate;
    thumbnail?: string;
  }): string {
    const id = newId("req");
    const request: PickupRequest = { ...input, id, status: "open", createdAt: Date.now(), sample: false };
    set((s) => ({ ...s, requests: [request, ...s.requests] }));
    return id;
  },
  cancelRequest(id: string) {
    patchRequest(id, (r) => ({ ...r, status: "cancelled" }));
  },
  acceptRequest(id: string, collectorId: string) {
    patchRequest(id, (r) => (r.status === "open" ? { ...r, status: "accepted", collectorId, acceptedAt: Date.now() } : r));
  },
  releaseRequest(id: string) {
    patchRequest(id, (r) =>
      r.status === "accepted" ? { ...r, status: "open", collectorId: undefined, acceptedAt: undefined } : r,
    );
  },
  completeRequest(id: string, verified: VerifiedLine[]) {
    patchRequest(id, (r) => ({ ...r, status: "completed", verified, completedAt: Date.now() }));
  },
  confirmReceipt(id: string) {
    patchRequest(id, (r) => ({ ...r, receiptConfirmed: true, disputed: false }));
  },
  disputeReceipt(id: string) {
    patchRequest(id, (r) => ({ ...r, disputed: true, receiptConfirmed: false }));
  },
  resetDemo() {
    const lang = state.lang;
    set(() => ({ ...seedState(), lang }));
  },
};
