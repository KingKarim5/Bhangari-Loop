"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AiBadge, Btn, Card, MaterialDot, Pill, SparkIcon, buttonClass } from "@/components/kit";
import { Reasons } from "@/components/Reasons";
import { useSpeech } from "@/components/household/useSpeech";
import { aiStatus, analyzePhoto, preparePhoto, understandText, type AiCallError } from "@/lib/ai-client";
import { AREA_IDS, AREAS, type AreaId } from "@/lib/areas";
import { mergeItems, priceBoosters, type BoosterTip } from "@/lib/boosters";
import { applyCalibration, buildCalibration } from "@/lib/calibration";
import { useT, type TKey } from "@/lib/i18n";
import { MATERIAL_IDS, MATERIALS, type MaterialId } from "@/lib/materials";
import { suggestCollectors } from "@/lib/matching";
import { parseLocal } from "@/lib/parse-local";
import { estimateValue, formatTaka, round1 } from "@/lib/pricing";
import { COLLECTORS, collectorById, householdById } from "@/lib/seed";
import { SLOT_IDS, SLOTS } from "@/lib/slots";
import { actions, useAppState } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { AiEstimate, DayId, EstimateSource, ListingItem, PickupRequest, SlotId } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "photo" | "voice" | "text";
type Note = { en: string; bn: string };

const EXAMPLES = [
  "৫ কেজি পুরনো পেপার আর কিছু বোতল, কাল বিকালে নিতে পারবেন?",
  "About 10 kg cardboard boxes, a broken plastic chair and some cans. Today evening.",
  "puran boi khata 4 kg ar 2 ta loha r rod, kal sokale",
];

let itemSeq = 0;
const newItemId = () => `it_${Date.now().toString(36)}_${itemSeq++}`;

export function NewPickup({ onBooked }: { onBooked: (id: string) => void }) {
  const { t, lang } = useT();
  const state = useAppState();
  const household = householdById(state.householdId);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mode, setMode] = useState<Mode>("photo");
  const [ai, setAi] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<TKey | null>(null);

  const [items, setItems] = useState<ListingItem[]>([]);
  const [estimate, setEstimate] = useState<AiEstimate | undefined>();
  const [notes, setNotes] = useState<{ contamination: Note[]; notSellable: Note[] }>({ contamination: [], notSellable: [] });
  const [thumb, setThumb] = useState<string | undefined>();
  const [tips, setTips] = useState<BoosterTip[]>([]);
  const [more, setMore] = useState("");
  const [moreBusy, setMoreBusy] = useState(false);
  const [calibratedN, setCalibratedN] = useState(0);

  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [speechLang, setSpeechLang] = useState<"bn-BD" | "en-US">("bn-BD");

  const [area, setArea] = useState<AreaId>(household.area);
  const [addressNote, setAddressNote] = useState("");
  const [day, setDay] = useState<DayId>("today");
  const [slot, setSlot] = useState<SlotId>("s17");

  const speech = useSpeech((finalText, interimText) => {
    setText(finalText);
    setInterim(interimText);
  });

  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  const calibration = useMemo(
    () => buildCalibration(state.includeSample ? state.requests : state.requests.filter((r) => !r.sample)),
    [state.requests, state.includeSample],
  );
  const value = estimateValue(items);

  function reset() {
    setStep(1);
    setItems([]);
    setEstimate(undefined);
    setNotes({ contamination: [], notSellable: [] });
    setThumb(undefined);
    setTips([]);
    setMore("");
    setText("");
    setInterim("");
    setProblem(null);
    setAddressNote("");
  }

  function errorKey(e: AiCallError): TKey {
    return e === "rate_limited" ? "aiRateLimited" : "aiOffline";
  }

  /* ---------------------------- photo → list ---------------------------- */
  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    setBusy(true);
    try {
      const { upload, thumb: small } = await preparePhoto(file);
      setThumb(small);
      const res = await analyzePhoto(upload);
      if (!res.ok) {
        setProblem(errorKey(res.error));
        return;
      }
      if (!res.data.isScrap || res.data.items.length === 0) {
        setProblem("notScrap");
        return;
      }
      const raw: Partial<Record<MaterialId, number>> = {};
      const calibrated: Partial<Record<MaterialId, number>> = {};
      let usedSamples = 0;
      const next: ListingItem[] = res.data.items.map((it) => {
        raw[it.material] = round1((it.kgMin + it.kgMax) / 2);
        const adj = applyCalibration(it.material, it.kgMin, it.kgMax, calibration);
        calibrated[it.material] = round1((adj.kgMin + adj.kgMax) / 2);
        usedSamples = Math.max(usedSamples, calibration[it.material]?.samples ?? 0);
        return {
          id: newItemId(),
          material: it.material,
          label: lang === "bn" ? it.labelBn : it.labelEn,
          seen: lang === "bn" ? it.seenBn : it.seenEn,
          confidence: it.confidence,
          kgMin: adj.kgMin,
          kgMax: adj.kgMax,
        };
      });
      setItems(next);
      setCalibratedN(usedSamples);
      setEstimate({ source: "photo", kgByMaterial: calibrated, rawKgByMaterial: raw, confidence: res.data.confidence, byModel: true });
      setNotes({ contamination: res.data.contamination, notSellable: res.data.notSellable });
      setTips(res.data.boosters);
      setStep(2);
    } catch {
      setProblem("aiOffline");
    } finally {
      setBusy(false);
    }
  }

  /* ----------------------------- text → list ---------------------------- */
  async function onUnderstand(source: EstimateSource) {
    const input = (text + " " + interim).trim();
    if (input.length < 2) return;
    speech.stop();
    setProblem(null);
    setBusy(true);
    try {
      const res = ai !== false ? await understandText(input) : null;
      if (res && res.ok && res.data.items.length > 0) {
        const kg: Partial<Record<MaterialId, number>> = {};
        const next = res.data.items.map((it) => {
          kg[it.material] = round1((it.kgMin + it.kgMax) / 2);
          return {
            id: newItemId(),
            material: it.material,
            label: lang === "bn" ? it.labelBn : it.labelEn,
            seen: lang === "bn" ? it.seenBn : it.seenEn,
            confidence: it.confidence,
            kgMin: it.kgMin,
            kgMax: it.kgMax,
          };
        });
        setItems(next);
        setTips(res.data.boosters);
        setCalibratedN(0);
        setEstimate({ source, kgByMaterial: kg, rawKgByMaterial: kg, confidence: res.data.confidence, byModel: true });
        setNotes({ contamination: [], notSellable: res.data.notSellable });
        if (res.data.day) setDay(res.data.day);
        if (res.data.slot) setSlot(res.data.slot);
        setStep(2);
        return;
      }
      if (res && res.ok) {
        setProblem("nothingFound");
        return;
      }
      // AI unavailable → transparent offline keyword fallback.
      const local = parseLocal(input);
      if (local.items.length === 0) {
        setProblem(res && !res.ok ? errorKey(res.error) : "nothingFound");
        return;
      }
      const kg: Partial<Record<MaterialId, number>> = {};
      setItems(
        local.items.map((it) => {
          kg[it.material] = round1((it.kgMin + it.kgMax) / 2);
          return { id: newItemId(), ...it };
        }),
      );
      setCalibratedN(0);
      setEstimate({ source, kgByMaterial: kg, rawKgByMaterial: kg, confidence: "low", byModel: false });
      setNotes({ contamination: [], notSellable: [] });
      setTips([]);
      if (local.day) setDay(local.day);
      if (local.slot) setSlot(local.slot);
      toast(t("aiOfflineText"), "warn");
      setStep(2);
    } finally {
      setBusy(false);
    }
  }

  function addManual() {
    setItems((list) => [...list, { id: newItemId(), material: "newspaper", kgMin: 1, kgMax: 2 }]);
  }

  /** "Forgot something?" — describe extra items; they are merged into the list. */
  async function onAddMore() {
    const input = more.trim();
    if (input.length < 2) return;
    setMoreBusy(true);
    try {
      const res = ai !== false ? await understandText(input) : null;
      let incoming: ListingItem[] = [];
      let usedAi = false;
      if (res && res.ok && res.data.items.length > 0) {
        usedAi = true;
        incoming = res.data.items.map((it) => ({
          id: newItemId(),
          material: it.material,
          label: lang === "bn" ? it.labelBn : it.labelEn,
          seen: lang === "bn" ? it.seenBn : it.seenEn,
          confidence: it.confidence,
          kgMin: it.kgMin,
          kgMax: it.kgMax,
        }));
        setTips((prev) => [...prev, ...res.data.boosters].slice(0, 4));
      } else {
        incoming = parseLocal(input).items.map((it) => ({ id: newItemId(), ...it }));
      }
      if (incoming.length === 0) {
        toast(t("nothingFound"), "warn");
        return;
      }
      setItems((list) => mergeItems(list, incoming));
      setMore("");
      toast(usedAi ? t("addedN") : `${t("addedN")} · ${t("offlineParse")}`);
    } finally {
      setMoreBusy(false);
    }
  }

  function updateItem(id: string, patch: Partial<ListingItem>) {
    setItems((list) =>
      list.map((it) => {
        if (it.id !== id) return it;
        const next = { ...it, ...patch };
        if (patch.material) next.label = undefined;
        if (next.kgMin > next.kgMax) next.kgMax = next.kgMin;
        return next;
      }),
    );
  }

  function book() {
    if (items.length === 0) {
      toast(t("needItems"), "warn");
      return;
    }
    const id = actions.createRequest({
      householdId: household.id,
      area,
      addressNote: addressNote.trim().slice(0, 120),
      day,
      slot,
      items: items.filter((i) => i.kgMax > 0),
      estimate,
      thumbnail: thumb,
    });
    toast(t("booked"));
    reset();
    onBooked(id);
  }

  const preview: PickupRequest = {
    id: "preview",
    householdId: household.id,
    area,
    addressNote,
    day,
    slot,
    items,
    status: "open",
    createdAt: 0,
    sample: false,
  };
  const likely = suggestCollectors(preview, COLLECTORS).slice(0, 2);

  return (
    <Card className="overflow-hidden">
      {/* Stepper */}
      <ol className="grid grid-cols-3 border-b border-line bg-paper-2/50 text-xs font-semibold sm:text-sm">
        {(["step1", "step2", "step3"] as TKey[]).map((k, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const active = step === n;
          const done = step > n;
          return (
            <li key={k} className={cn("flex items-center gap-2 px-3 py-3 sm:px-5", active && "bg-card")} aria-current={active ? "step" : undefined}>
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                  done ? "bg-leaf text-white" : active ? "bg-scrap text-white" : "bg-paper-3 text-ink-soft",
                )}
              >
                {done ? "✓" : n}
              </span>
              <span className={cn("truncate", !active && "text-ink-soft")}>{t(k)}</span>
            </li>
          );
        })}
      </ol>
      <div className="h-1 bg-paper-3" aria-hidden="true">
        <div
          className="h-full rounded-r-full bg-gradient-to-r from-scrap via-[#f2a33a] to-leaf transition-[width] duration-500 ease-out"
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>

      <div className="p-5 sm:p-6">
        {/* ------------------------------ STEP 1 ------------------------------ */}
        {step === 1 && (
          <div>
            <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl bg-paper-2 p-1.5" role="tablist">
              {(
                [
                  ["photo", "tabPhoto", "📷"],
                  ["voice", "tabVoice", "🎙"],
                  ["text", "tabText", "⌨"],
                ] as [Mode, TKey, string][]
              ).map(([m, k, icon]) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setProblem(null);
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition",
                    mode === m ? "bg-card text-ink shadow-sm" : "text-ink-soft hover:text-ink",
                  )}
                >
                  <span aria-hidden="true">{icon}</span> {t(k)}
                </button>
              ))}
            </div>

            {ai === false && (
              <div className="mb-4 rounded-xl border border-amber/30 bg-amber-soft px-4 py-3 text-sm text-ink">{t("aiOffline")}</div>
            )}

            {mode === "photo" && <PhotoPicker busy={busy} thumb={thumb} onPick={onPhoto} disabled={ai === false} />}

            {(mode === "voice" || mode === "text") && (
              <div>
                {mode === "voice" && (
                  <div className="mb-4">
                    {speech.supported ? (
                      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line p-6 text-center">
                        <button
                          onClick={() => (speech.listening ? speech.stop() : speech.start(speechLang, text))}
                          className={cn(
                            "grid h-24 w-24 place-items-center rounded-full text-4xl text-white shadow-lg transition",
                            speech.listening ? "animate-pulse bg-danger" : "bg-scrap hover:bg-scrap-deep",
                          )}
                          aria-label={speech.listening ? t("voiceListening") : t("voiceCta")}
                        >
                          🎙
                        </button>
                        <div className="font-semibold">{speech.listening ? t("voiceListening") : t("voiceCta")}</div>
                        <div className="flex items-center gap-2 text-xs text-ink-soft">
                          {t("voiceLang")}:
                          {(["bn-BD", "en-US"] as const).map((l) => (
                            <button
                              key={l}
                              onClick={() => setSpeechLang(l)}
                              className={cn("rounded-md px-2 py-0.5 font-bold", speechLang === l ? "bg-ink text-paper" : "bg-paper-2")}
                            >
                              {l === "bn-BD" ? "বাংলা" : "English"}
                            </button>
                          ))}
                        </div>
                        <p className="text-xs text-ink-soft">{t("voiceHint")}</p>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-paper-2 px-4 py-3 text-sm text-ink-soft">{t("voiceUnsupported")}</div>
                    )}
                  </div>
                )}

                <label className="sr-only" htmlFor="req-text">
                  {t("textPlaceholder")}
                </label>
                <textarea
                  id="req-text"
                  value={text + (interim ? (text ? " " : "") + interim : "")}
                  onChange={(e) => {
                    setText(e.target.value.slice(0, 500));
                    setInterim("");
                  }}
                  rows={mode === "text" ? 4 : 3}
                  placeholder={t("textPlaceholder")}
                  className="w-full resize-none rounded-2xl border-2 border-line bg-card p-4 text-base leading-relaxed outline-none focus:border-scrap"
                />
                {mode === "text" && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-ink-soft">{t("tryExample")}:</span>
                    {EXAMPLES.map((ex, i) => (
                      <button key={i} onClick={() => setText(ex)} className="max-w-full truncate rounded-full bg-paper-2 px-3 py-1 text-xs hover:bg-paper-3">
                        {ex.length > 38 ? ex.slice(0, 36) + "…" : ex}
                      </button>
                    ))}
                  </div>
                )}
                <Btn variant="accent" size="lg" className="mt-4 w-full sm:w-auto" disabled={busy || (text + interim).trim().length < 2} onClick={() => onUnderstand(mode === "voice" ? "voice" : "text")}>
                  {busy ? <Spinner /> : <SparkIcon className="h-4 w-4" />} {t("understand")}
                </Btn>
              </div>
            )}

            {problem && (
              <div role="alert" className="mt-4 rounded-xl border border-amber/30 bg-amber-soft px-4 py-3 text-sm">
                {t(problem)}
              </div>
            )}

            <div className="mt-6 border-t border-line pt-4">
              <button
                onClick={() => {
                  if (items.length === 0) addManual();
                  setEstimate(undefined);
                  setStep(2);
                }}
                className="text-sm font-semibold text-ink-soft underline decoration-dotted underline-offset-4 hover:text-ink"
              >
                ✎ {t("tabManual")}
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------ STEP 2 ------------------------------ */}
        {step === 2 && (
          <div>
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt="" className="h-14 w-14 rounded-xl object-cover ring-2 ring-line" />
                )}
                <div>
                  <h3 className="font-display text-xl font-bold">{t("yourList")}</h3>
                  <p className="text-sm text-ink-soft">{t("editHint")}</p>
                </div>
              </div>
              {estimate && (
                <div className="flex flex-col items-end gap-1">
                  <AiBadge byModel={estimate.byModel} />
                  {estimate.byModel && (
                    <span className="text-xs text-ink-soft">
                      {t("confidence")}: <b>{t(`conf_${estimate.confidence}` as TKey)}</b>
                    </span>
                  )}
                </div>
              )}
            </div>

            <ul className="space-y-2.5">
              {items.map((it) => (
                <li key={it.id} className="rounded-2xl border border-line bg-paper/60 p-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center gap-3">
                    <MaterialDot id={it.material} />
                    <div className="min-w-0 flex-1">
                      <label className="sr-only" htmlFor={`mat-${it.id}`}>
                        {t("material")}
                      </label>
                      <select
                        id={`mat-${it.id}`}
                        value={it.material}
                        onChange={(e) => updateItem(it.id, { material: e.target.value as MaterialId })}
                        className="w-full truncate rounded-lg border border-line bg-card px-2 py-2 text-sm font-semibold"
                      >
                        {MATERIAL_IDS.map((m) => (
                          <option key={m} value={m}>
                            {MATERIALS[m].emoji} {MATERIALS[m][lang]}
                          </option>
                        ))}
                      </select>
                      {(it.seen || it.label) && (
                        <div className="mt-1 flex items-center gap-1 truncate text-xs text-ink-soft">
                          {it.seen && <SparkIcon className="h-2.5 w-2.5 shrink-0 text-scrap" />}
                          <span className="truncate">{it.seen ? `${t("aiSaw")}: ${it.seen}` : `“${it.label}”`}</span>
                        </div>
                      )}
                      {it.confidence === "low" && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-soft px-1.5 py-0.5 text-[11px] font-semibold text-amber">
                          ⚠ {t("checkThis")}
                        </div>
                      )}
                    </div>
                    <button onClick={() => setItems((l) => l.filter((x) => x.id !== it.id))} className="grid h-10 w-10 place-items-center rounded-lg text-ink-soft hover:bg-paper-2" aria-label={t("remove")}>
                      ✕
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2 pl-12 text-sm">
                    <KgInput value={it.kgMin} onChange={(v) => updateItem(it.id, { kgMin: v })} label={t("kgFrom")} />
                    <span className="text-ink-soft">{t("kgTo")}</span>
                    <KgInput value={it.kgMax} onChange={(v) => updateItem(it.id, { kgMax: v })} label={t("kgTo")} />
                    <span className="text-ink-soft">kg</span>
                    <span className="ml-auto text-xs font-semibold text-ink-soft tabular">
                      {formatTaka(it.kgMin * MATERIALS[it.material].ratePerKg[0], lang)}–{formatTaka(it.kgMax * MATERIALS[it.material].ratePerKg[1], lang)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Btn variant="ghost" onClick={addManual} className="justify-start">
                ＋ {t("addItem")}
              </Btn>
              <form
                className="flex flex-1 items-center gap-2 rounded-xl border-2 border-dashed border-line bg-card/60 p-1 pl-3 focus-within:border-scrap"
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddMore();
                }}
              >
                <span className="hidden text-xs font-semibold text-ink-soft md:inline">{t("addMoreTitle")}</span>
                <input
                  value={more}
                  onChange={(e) => setMore(e.target.value.slice(0, 300))}
                  placeholder={t("addMorePh")}
                  aria-label={t("addMoreTitle")}
                  className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                <Btn type="submit" size="sm" variant="accent" disabled={moreBusy || more.trim().length < 2}>
                  {moreBusy ? <Spinner /> : <SparkIcon />} {t("addMoreBtn")}
                </Btn>
              </form>
            </div>

            <Boosters tips={tips} items={items} />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-night via-night to-night-2 p-4 text-on-night shadow-lg">
              <div>
                <div className="text-xs uppercase tracking-widest text-on-night/60">{t("worth")}</div>
                <div className="font-display text-3xl font-extrabold tabular">
                  {formatTaka(value.min, lang)} – {formatTaka(value.max, lang)}
                </div>
              </div>
              <div className="max-w-[16rem] text-right text-xs text-on-night/60">
                {t("worthNote")}
                {calibratedN > 0 && estimate?.source === "photo" && (
                  <div className="mt-1 text-scrap">↻ {t("calibrated", { n: calibratedN })}</div>
                )}
              </div>
            </div>

            {(notes.contamination.length > 0 || notes.notSellable.length > 0) && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {notes.contamination.length > 0 && (
                  <NoteBox title={t("watchOut")} tone="amber" notes={notes.contamination} />
                )}
                {notes.notSellable.length > 0 && <NoteBox title={t("wontSell")} tone="muted" notes={notes.notSellable} />}
              </div>
            )}

            <div className="mt-6 flex justify-between gap-3">
              <Btn variant="ghost" onClick={() => setStep(1)}>
                ← {t("back")}
              </Btn>
              <Btn variant="primary" size="lg" disabled={items.length === 0} onClick={() => setStep(3)}>
                {t("next")} →
              </Btn>
            </div>
          </div>
        )}

        {/* ------------------------------ STEP 3 ------------------------------ */}
        {step === 3 && (
          <div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="area" className="mb-1.5 block text-sm font-bold">
                  {t("where")}
                </label>
                <select id="area" value={area} onChange={(e) => setArea(e.target.value as AreaId)} className="h-12 w-full rounded-xl border-2 border-line bg-card px-3 font-semibold">
                  {AREA_IDS.map((a) => (
                    <option key={a} value={a}>
                      {AREAS[a][lang]}
                    </option>
                  ))}
                </select>
                <input
                  value={addressNote}
                  onChange={(e) => setAddressNote(e.target.value)}
                  placeholder={t("addressNote")}
                  aria-label={t("addressNote")}
                  maxLength={120}
                  className="mt-2 h-12 w-full rounded-xl border-2 border-line bg-card px-3"
                />
              </div>
              <div>
                <div className="mb-1.5 text-sm font-bold">{t("when")}</div>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  {(["today", "tomorrow"] as DayId[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDay(d)}
                      aria-pressed={day === d}
                      className={cn("h-12 rounded-xl border-2 font-bold", day === d ? "border-ink bg-ink text-paper" : "border-line bg-card")}
                    >
                      {t(d)}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {SLOT_IDS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSlot(s)}
                      aria-pressed={slot === s}
                      className={cn("h-12 rounded-xl border-2 text-sm font-semibold", slot === s ? "border-scrap bg-scrap-soft text-scrap-deep" : "border-line bg-card")}
                    >
                      {SLOTS[s][lang]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 text-sm font-bold">{t("likelyCollectors")}</div>
              <div className="grid gap-2">
                {likely.map((s) => {
                  const c = collectorById(s.collectorId)!;
                  return (
                    <div key={c.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-paper/60 p-3 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3 sm:w-44">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-ink font-bold text-paper">{c.name[0]}</span>
                        <div>
                          <div className="font-semibold">{c.name}</div>
                          <div className="text-xs text-ink-soft">★ {c.rating} · {s.score}% {t("match")}</div>
                        </div>
                      </div>
                      <Reasons reasons={s.reasons.filter((r) => r.kind !== "value")} compact forHousehold />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper-2 p-4">
              <div>
                <div className="text-xs text-ink-soft">{t("worth")}</div>
                <div className="font-display text-2xl font-extrabold tabular">
                  {formatTaka(value.min, lang)} – {formatTaka(value.max, lang)}
                </div>
              </div>
              <div className="flex gap-2">
                <Btn variant="ghost" onClick={() => setStep(2)}>
                  ← {t("back")}
                </Btn>
                <Btn variant="accent" size="lg" onClick={book}>
                  ✓ {t("confirmBooking")}
                </Btn>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function PhotoPicker({ busy, thumb, onPick, disabled }: { busy: boolean; thumb?: string; onPick: (f: File | undefined) => void; disabled?: boolean }) {
  const { t } = useT();
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState(0);
  const msgs: TKey[] = ["analyzing", "analyzing2", "analyzing3"];

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setMsg((m) => (m + 1) % 3), 1600);
    return () => clearInterval(id);
  }, [busy]);

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        id="photo-input"
        disabled={busy || disabled}
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <label
        htmlFor="photo-input"
        className={cn(
          "group relative flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed border-ink/25 bg-[repeating-linear-gradient(135deg,transparent_0_14px,rgba(0,0,0,0.025)_14px_28px)] p-6 text-center transition hover:border-scrap hover:bg-scrap-soft/40",
          busy && "pointer-events-none opacity-70",
          disabled && !busy && "cursor-not-allowed border-ink/15 opacity-60 grayscale hover:border-ink/15 hover:bg-transparent",
        )}
        aria-disabled={disabled || busy}
        onClick={(e) => {
          if (disabled || busy) e.preventDefault();
        }}
      >
        {thumb && busy && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[1px]" />
        )}
        {busy && (
          <span className="pointer-events-none absolute inset-x-0 h-16 animate-[scan_1.6s_ease-in-out_infinite_alternate] bg-gradient-to-b from-transparent via-scrap/25 to-transparent" aria-hidden="true">
            <span className="absolute inset-x-0 top-1/2 h-0.5 bg-scrap/80 shadow-[0_0_12px_var(--scrap)]" />
          </span>
        )}
        {busy ? (
          <div className="relative flex flex-col items-center gap-3">
            <div className="relative h-16 w-16">
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-scrap/25 border-t-scrap" />
              <SparkIcon className="absolute inset-0 m-auto h-6 w-6 text-scrap" />
            </div>
            <div className="font-semibold" aria-live="polite">
              {t(msgs[msg])}
            </div>
          </div>
        ) : (
          <>
            <span className={cn("grid h-16 w-16 place-items-center rounded-2xl bg-ink text-3xl text-paper transition", !disabled && "group-hover:scale-105 group-hover:bg-scrap")}>📷</span>
            {disabled ? (
              <span className="rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold text-ink-soft">{t("photoNeedsAi")}</span>
            ) : (
              <span className={buttonClass("accent", "md", "pointer-events-none")}>{t("photoCta")}</span>
            )}
            <span className="max-w-sm text-xs text-ink-soft">{t("photoHint")}</span>
          </>
        )}
      </label>
    </div>
  );
}

function Boosters({ tips, items }: { tips: BoosterTip[]; items: ListingItem[] }) {
  const { t, lang } = useT();
  const priced = useMemo(() => priceBoosters(tips, items), [tips, items]);
  if (priced.length === 0) return null;
  const total = priced.reduce((s, b) => s + b.upTo, 0);
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-leaf/25 bg-gradient-to-br from-leaf-soft via-card to-amber-soft/60 p-4 animate-in fade-in slide-in-from-bottom-2">
      <div className="mb-1 flex items-center gap-2 font-display text-lg font-bold text-ink">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-leaf text-sm text-white">↑</span>
        {t("boostTitle")}
      </div>
      <p className="mb-3 text-xs text-ink-soft">{t("boostSub")}</p>
      <ul className="space-y-2">
        {priced.map((b, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl bg-card/80 p-2.5 text-sm">
            <MaterialDot id={b.to ?? b.from} className="h-8 w-8 text-base" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold leading-snug">{b[lang]}</div>
              <div className="text-xs text-ink-soft">
                {MATERIALS[b.from][lang]}
                {b.to && ` → ${MATERIALS[b.to][lang]}`} · {t("boostPerKg", { taka: formatTaka(b.perKg, lang) })}
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-leaf px-2 py-1 text-xs font-bold text-white tabular dark:text-[#04140b]">
              {t("boostUpTo", { taka: formatTaka(b.upTo, lang) })}
            </span>
          </li>
        ))}
      </ul>
      {priced.length > 1 && <p className="mt-2 text-xs font-semibold text-leaf">{t("boostTotal", { taka: formatTaka(total, lang) })}</p>}
    </div>
  );
}

function KgInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      max={300}
      step={0.5}
      value={Number.isFinite(value) ? value : 0}
      aria-label={label}
      onChange={(e) => onChange(Math.max(0, Math.min(300, parseFloat(e.target.value) || 0)))}
      className="h-10 w-20 rounded-lg border border-line bg-card px-2 text-center font-semibold tabular"
    />
  );
}

function NoteBox({ title, tone, notes }: { title: string; tone: "amber" | "muted"; notes: Note[] }) {
  const { lang } = useT();
  return (
    <div className={cn("rounded-2xl p-4 text-sm", tone === "amber" ? "bg-amber-soft" : "bg-paper-2")}>
      <div className="mb-1.5 flex items-center gap-2 font-bold">
        <Pill tone={tone === "amber" ? "amber" : "muted"}>{tone === "amber" ? "!" : "✕"}</Pill> {title}
      </div>
      <ul className="space-y-1">
        {notes.map((n, i) => (
          <li key={i} className="text-ink-2">
            • {n[lang]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />;
}
