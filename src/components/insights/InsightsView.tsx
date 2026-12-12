"use client";

import { useMemo } from "react";
import { Card, MaterialDot, SparkIcon, PageTitle } from "@/components/kit";
import { ErrorChart } from "@/components/insights/ErrorChart";
import { accuracySeries, buildCalibration, meanError, PRIOR_WEIGHT } from "@/lib/calibration";
import { useT } from "@/lib/i18n";
import { MATERIAL_IDS, MATERIALS } from "@/lib/materials";
import { formatNum, formatTaka, verifiedTotal } from "@/lib/pricing";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

export function InsightsView() {
  const { t, lang } = useT();
  const state = useAppState();

  const requests = useMemo(
    () => (state.includeSample ? state.requests : state.requests.filter((r) => !r.sample)),
    [state.requests, state.includeSample],
  );
  const series = useMemo(() => accuracySeries(requests), [requests]);
  const calibration = useMemo(() => buildCalibration(requests), [requests]);

  const impact = useMemo(() => {
    const done = requests.filter((r) => r.status === "completed" && r.verified);
    let kg = 0;
    let taka = 0;
    const households = new Set<string>();
    for (const r of done) {
      const v = verifiedTotal(r.verified!);
      kg += v.kg;
      taka += v.taka;
      households.add(r.householdId);
    }
    return { pickups: done.length, kg, taka, households: households.size };
  }, [requests]);

  const learned = MATERIAL_IDS.map((m) => calibration[m]).filter((c) => c !== undefined);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <PageTitle icon="📈" gradient="from-[#4a6378] to-[#7fa1bd]" title={t("insTitle")} sub={t("insSub")} />
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 text-sm font-semibold">
          <input type="checkbox" checked={state.includeSample} onChange={(e) => actions.setIncludeSample(e.target.checked)} className="h-4 w-4 accent-[var(--scrap)]" />
          {t("includeSample")}
        </label>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={t("errNow")} value={series.length ? `${meanError(series)}%` : "—"} dark />
        <Kpi accent="var(--chart-raw)" label={t("errRaw")} value={series.length ? `${meanError(series, "rawErrorPct")}%` : "—"} />
        <Kpi accent="var(--amber)" label={t("pairs")} value={formatNum(series.length, lang, 0)} />
        <Kpi accent="var(--leaf)" label={t("statPaid")} value={formatTaka(impact.taka, lang)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-1 font-display text-xl font-bold">{t("chartTitle")}</h2>
          <p className="mb-4 text-sm text-ink-soft">
            {lang === "bn" ? "যত নিচে, তত ভালো। শুধু ছবি-ভিত্তিক এআই অনুমান গণনা করা হয়।" : "Lower is better. Only AI photo estimates are counted."}
          </p>
          {series.length === 0 ? <p className="py-10 text-center text-ink-soft">{t("noPairs")}</p> : <ErrorChart points={series} />}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-display text-xl font-bold">{t("learned")}</h2>
            <p className="mb-4 text-sm text-ink-soft">{t("learnedSub")}</p>
            {learned.length === 0 ? (
              <p className="text-sm text-ink-soft">{t("noPairs")}</p>
            ) : (
              <ul className="space-y-3">
                {learned.map((c) => {
                  const pct = Math.round(Math.abs(c.factor - 1) * 100);
                  const text = pct < 5 ? t("factorOk") : c.factor > 1 ? t("factorUp", { pct }) : t("factorDown", { pct });
                  return (
                    <li key={c.material} className="flex items-center gap-3">
                      <MaterialDot id={c.material} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{MATERIALS[c.material][lang]}</div>
                        <div className="text-xs text-ink-soft">
                          {text} · {c.samples === 1 ? t("fromOne") : t("fromN", { n: c.samples })}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "rounded-lg px-2 py-1 font-display text-sm font-bold tabular",
                          pct < 5 ? "bg-leaf-soft text-leaf" : "bg-paper-2 text-ink",
                        )}
                      >
                        ×{c.factor.toFixed(2)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="bg-paper-2/60 p-5">
            <h3 className="mb-2 flex items-center gap-2 font-bold">
              <SparkIcon /> {t("howItWorks")}
            </h3>
            <p className="text-sm leading-relaxed text-ink-2">{t("howItWorksText")}</p>
            <p className="mt-3 rounded-lg bg-card px-3 py-2 font-mono text-xs text-ink-soft">
              factor = (Σ scale÷AI + {PRIOR_WEIGHT}) ÷ (n + {PRIOR_WEIGHT})
            </p>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 font-bold">{t("impact")}</h3>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-ink-soft">{t("statPickups")}</dt>
                <dd className="font-display text-2xl font-bold tabular">{formatNum(impact.pickups, lang, 0)}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">{t("statKg")}</dt>
                <dd className="font-display text-2xl font-bold tabular">{formatNum(Math.round(impact.kg), lang, 0)} kg</dd>
              </div>
            </dl>
            {state.includeSample && <p className="mt-3 text-xs text-ink-soft">{t("statsNote")}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, dark, accent = "var(--scrap)" }: { label: string; value: string; dark?: boolean; accent?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5 animate-in fade-in slide-in-from-bottom-2",
        dark ? "border-night bg-gradient-to-br from-night to-night-2 text-on-night" : "border-line bg-card",
      )}
    >
      <span className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} aria-hidden="true" />
      <div className="font-display text-3xl font-extrabold tabular">{value}</div>
      <div className={cn("mt-1 text-sm", dark ? "text-on-night/70" : "text-ink-soft")}>{label}</div>
    </div>
  );
}
