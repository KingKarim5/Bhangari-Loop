"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Btn, Card, MaterialDot, Modal, SampleBadge, buttonClass, PageTitle } from "@/components/kit";
import { motion } from "motion/react";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Reasons } from "@/components/Reasons";
import { Receipt } from "@/components/Receipt";
import { WeighIn } from "@/components/collector/WeighIn";
import { AREAS, distanceKm, mapsLink } from "@/lib/areas";
import { translate, useT, type TKey } from "@/lib/i18n";
import { MATERIALS } from "@/lib/materials";
import { planRoute, rankForCollector } from "@/lib/matching";
import { estimateValue, formatNum, formatTaka, totalKg, verifiedTotal } from "@/lib/pricing";
import { collectorById, householdById } from "@/lib/seed";
import { SLOTS } from "@/lib/slots";
import { actions, useAppState } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { PickupRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

// The map reads `window` when imported, so it loads in the browser only, in its own bundle.
const ScrapMap = dynamic(() => import("@/components/collector/ScrapMap"), {
  ssr: false,
  loading: () => <div className="h-[380px] animate-pulse rounded-2xl bg-paper-2 ring-1 ring-line sm:h-[460px]" />,
});

// Reads the current date, so it renders in the browser only.
const EarningsCard = dynamic(() => import("@/components/collector/EarningsCard"), {
  ssr: false,
  loading: () => <div className="mb-8 h-[420px] animate-pulse rounded-2xl bg-paper-2 ring-1 ring-line" />,
});

export function CollectorView() {
  const { t, lang } = useT();
  const state = useAppState();
  const collector = collectorById(state.collectorId)!;
  const [weighId, setWeighId] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [tab, setTab] = useState<"open" | "route">("open");

  useEffect(() => {
    if (state.role !== "collector") actions.setRole("collector");
  }, [state.role]);

  const ranked = useMemo(
    () => rankForCollector(state.requests.filter((r) => r.status === "open"), collector),
    [state.requests, collector],
  );
  const route = useMemo(
    () => planRoute(state.requests.filter((r) => r.status === "accepted" && r.collectorId === collector.id), collector),
    [state.requests, collector],
  );
  const completed = useMemo(
    () =>
      state.requests
        .filter((r) => r.status === "completed" && r.collectorId === collector.id && !r.sample)
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    [state.requests, collector.id],
  );

  const briefing = useMemo(() => {
    let km = 0;
    let here = collector.base;
    let kg = 0;
    let taka = 0;
    for (const r of route) {
      km += distanceKm(here, r.area);
      here = r.area;
      kg += totalKg(r.items).mid;
      taka += estimateValue(r.items).max;
    }
    return { n: route.length, km: Math.round(km * 10) / 10, kg: Math.round(kg), taka };
  }, [route, collector.base]);

  const weighing = state.requests.find((r) => r.id === weighId);
  const receipt = state.requests.find((r) => r.id === receiptId);

  function accept(r: PickupRequest) {
    actions.acceptRequest(r.id, collector.id);
    toast(`✓ ${householdById(r.householdId).name} · ${AREAS[r.area][lang]}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageTitle icon="🛺" gradient="from-[#1d7a4c] to-[#3dba7d]" title={t("colHello", { name: collector.name })} sub={t("colSub")} />
        </div>
        <div className="text-sm text-ink-soft">
          📍 {AREAS[collector.base][lang]} · 🕔 {collector.slots.map((s) => SLOTS[s][lang]).join(", ")}
        </div>
      </div>

      {/* Daily briefing */}
      <Card className="relative mb-6 overflow-hidden border-night bg-gradient-to-br from-night via-night to-night-2 text-on-night">
        <div className="animate-drift pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-scrap/25 blur-3xl" aria-hidden="true" />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-scrap to-[#f2a33a] text-2xl shadow-lg">🧭</div>
          <div className="flex-1">
            <div className="text-xs font-bold uppercase tracking-widest text-on-night/60">{t("briefing")}</div>
            <div className="font-display text-xl font-bold">
              {briefing.n === 0
                ? t("noRoute")
                : t("briefingText", {
                    n: formatNum(briefing.n, lang, 0),
                    stopWord: briefing.n === 1 ? "stop" : "stops",
                    kg: formatNum(briefing.kg, lang, 0),
                    taka: formatTaka(briefing.taka, lang),
                    km: formatNum(briefing.km, lang),
                  })}
            </div>
          </div>
          {route.length > 0 && (
            <Btn variant="accent" onClick={() => setTab("route")}>
              {t("myRoute")} →
            </Btn>
          )}
        </div>
      </Card>

      {/* The day's money: paid out, shop value, what the collector keeps */}
      <div className="mb-8">
        <EarningsCard collectorId={collector.id} />
      </div>

      {/* 3D map of nearby piles */}
      <section className="mb-8" aria-labelledby="map-h">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="map-h" className="flex items-center gap-2 font-display text-xl font-bold">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-scrap to-[#f2a33a] text-base text-white shadow">🏙</span>
              {t("mapTitle")}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-soft">{t("mapSub")}</p>
          </div>
        </div>
        <ScrapMap open={ranked} route={route} base={collector.base} onAccept={accept} />
      </section>

      {/* Tabs on mobile, two columns on desktop */}
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-paper-2 p-1.5 lg:hidden" role="tablist">
        {(["open", "route"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn("rounded-xl py-3 text-sm font-bold", tab === k ? "bg-card shadow-sm" : "text-ink-soft")}
          >
            {k === "open" ? `${t("openNearby")} (${ranked.length})` : `${t("myRoute")} (${route.length})`}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className={cn(tab !== "open" && "hidden lg:block")} aria-labelledby="open-h">
          <h2 id="open-h" className="mb-3 hidden font-display text-xl font-bold lg:block">
            {t("openNearby")} <span className="text-ink-soft">({ranked.length})</span>
          </h2>
          {ranked.length === 0 ? (
            <Card className="p-6 text-center text-ink-soft">{t("noOpen")}</Card>
          ) : (
            <Stagger className="space-y-3">
              {ranked.map((s) => {
                const r = s.request;
                const hh = householdById(r.householdId);
                return (
                  <StaggerItem key={r.id} layout>
                    <Card className="p-4 transition-shadow duration-300 hover:shadow-lg">
                      <div className="flex items-start gap-3">
                        <ScoreRing score={s.score} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold">{hh.name}</span>
                            <span className="text-ink-soft">· {AREAS[r.area][lang]}</span>
                            <SampleBadge sample={r.sample} />
                          </div>
                          <div className="text-sm text-ink-soft">
                            {t(r.day)} · {SLOTS[r.slot][lang]}
                            {r.addressNote && ` · ${r.addressNote}`}
                          </div>
                        </div>
                        {r.thumbnail && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.thumbnail} alt="" className="h-12 w-12 rounded-xl object-cover ring-1 ring-line" />
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {r.items.map((i) => (
                          <span key={i.id} className="inline-flex items-center gap-1.5 rounded-lg bg-paper-2 py-1 pl-1 pr-2 text-xs font-semibold">
                            <MaterialDot id={i.material} className="h-6 w-6 rounded-md text-sm" />
                            {MATERIALS[i.material][lang]} · {i.kgMin}–{i.kgMax} kg
                          </span>
                        ))}
                      </div>
                      <div className="mt-3">
                        <Reasons reasons={s.reasons} />
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <BigAction tone="accent" icon="✓" label="accept" onClick={() => accept(r)} />
                        <a href={mapsLink(r.area, r.addressNote)} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "lg", "flex-col gap-0 leading-tight")}>
                          <span>📍 {t("navigate")}</span>
                          <span className="text-[11px] font-medium text-ink-soft">{translate(lang === "en" ? "bn" : "en", "navigate")}</span>
                        </a>
                      </div>
                    </Card>
                  </StaggerItem>
                );
              })}
            </Stagger>
          )}
        </section>

        <section className={cn(tab !== "route" && "hidden lg:block")} aria-labelledby="route-h">
          <h2 id="route-h" className="mb-3 hidden font-display text-xl font-bold lg:block">
            {t("myRoute")} <span className="text-ink-soft">({route.length})</span>
          </h2>
          {route.length === 0 ? (
            <Card className="p-6 text-center text-ink-soft">{t("noRoute")}</Card>
          ) : (
            <ol className="relative space-y-3">
              <div className="absolute bottom-6 left-[27px] top-6 w-0.5 bg-[repeating-linear-gradient(180deg,var(--scrap)_0_8px,transparent_8px_14px)]" aria-hidden="true" />
              {route.map((r, idx) => {
                const hh = householdById(r.householdId);
                const kg = totalKg(r.items);
                return (
                  <li key={r.id} className="relative">
                    <Card className="ml-0 p-4">
                      <div className="flex items-start gap-3">
                        <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-scrap font-bold text-white ring-4 ring-paper">{idx + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">
                            {hh.name} · {AREAS[r.area][lang]}
                          </div>
                          <div className="text-sm text-ink-soft">
                            {t(r.day)} · {SLOTS[r.slot][lang]} · ≈{formatNum(kg.mid, lang)} kg
                          </div>
                          {r.addressNote && <div className="text-xs text-ink-soft">{r.addressNote}</div>}
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <a href={mapsLink(r.area, r.addressNote)} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "lg", "flex-col gap-0 leading-tight")}>
                          <span>📍 {t("navigate")}</span>
                          <span className="text-[11px] font-medium text-ink-soft">{translate(lang === "en" ? "bn" : "en", "navigate")}</span>
                        </a>
                        <BigAction tone="leaf" icon="⚖" label="enterKg" onClick={() => setWeighId(r.id)} />
                      </div>
                      <button onClick={() => actions.releaseRequest(r.id)} className="mt-2 text-xs font-semibold text-ink-soft underline-offset-4 hover:underline">
                        {t("release")}
                      </button>
                    </Card>
                  </li>
                );
              })}
            </ol>
          )}

          {completed.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-2 font-display text-lg font-bold">{t("doneToday")}</h3>
              <ul className="space-y-2">
                {completed.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => setReceiptId(r.id)} className="flex w-full items-center justify-between rounded-xl border border-line bg-card px-4 py-3 text-left hover:bg-paper-2">
                      <span className="font-semibold">
                        🧾 {householdById(r.householdId).name} · {AREAS[r.area][lang]}
                      </span>
                      <span className="font-display font-bold tabular">{formatTaka(verifiedTotal(r.verified!).taka, lang)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <Modal open={!!weighing} onClose={() => setWeighId(null)} title={t("weighIn")} wide>
        {weighing && (
          <WeighIn
            request={weighing}
            onDone={() => {
              setWeighId(null);
              setReceiptId(weighing.id);
              const learns = weighing.estimate?.byModel === true && weighing.estimate.source === "photo";
              toast(t(learns ? "completedToast" : "completedToastPlain"));
            }}
          />
        )}
      </Modal>

      <Modal open={!!receipt} onClose={() => setReceiptId(null)} title={t("receipt")}>
        {receipt && <Receipt request={receipt} />}
      </Modal>
    </div>
  );
}

/** Large, bilingual action button for collectors (icon + both languages). */
function BigAction({ tone, icon, label, onClick }: { tone: "accent" | "leaf"; icon: string; label: TKey; onClick: () => void }) {
  const { lang } = useT();
  const other = lang === "en" ? "bn" : "en";
  return (
    <button onClick={onClick} className={buttonClass(tone, "lg", "flex-col gap-0 leading-tight")}>
      <span>
        {icon} {translate(lang, label)}
      </span>
      <span className="text-[11px] font-medium opacity-80">{translate(other, label)}</span>
    </button>
  );
}

function ScoreRing({ score }: { score: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const tone = score >= 70 ? "var(--leaf)" : score >= 45 ? "var(--scrap)" : "var(--ink-soft)";
  return (
    <div className="relative h-12 w-12 shrink-0" role="img" aria-label={`${score}% match`}>
      <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" stroke="var(--paper-3)" strokeWidth="5" />
        <motion.circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${c}` }}
          animate={{ strokeDasharray: `${(score / 100) * c} ${c}` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-extrabold tabular">{score}</span>
    </div>
  );
}
