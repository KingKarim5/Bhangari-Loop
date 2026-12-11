"use client";

import { useState } from "react";
import { Card, MaterialDot, Pill, PageTitle } from "@/components/kit";
import { useT } from "@/lib/i18n";
import {
  MATERIAL_IDS,
  MATERIALS,
  NOT_SELLABLE_BN,
  NOT_SELLABLE_EN,
  RATES_ARE_VERIFIED,
  RATES_SOURCE_BN,
  RATES_SOURCE_EN,
  RATES_UPDATED,
  type MaterialId,
} from "@/lib/materials";
import { formatTaka } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function RatesView() {
  const { t, lang } = useT();
  const [calcMat, setCalcMat] = useState<MaterialId>("newspaper");
  const [calcKg, setCalcKg] = useState(5);
  const [lo, hi] = MATERIALS[calcMat].ratePerKg;
  const maxRate = Math.max(...MATERIAL_IDS.filter((m) => m !== "copper_brass").map((m) => MATERIALS[m].ratePerKg[1]));

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <PageTitle icon="৳" gradient="from-[#a46a00] to-[#e9b04a]" title={t("ratesTitle")} sub={t("ratesSub")} />
        </div>
        <div className="flex flex-col items-end gap-1 text-right text-xs text-ink-soft">
          <span>{t("updated", { date: RATES_UPDATED })}</span>
          {!RATES_ARE_VERIFIED && <Pill tone="amber">{t("sample")}</Pill>}
        </div>
      </div>
      {!RATES_ARE_VERIFIED && (
        <div className="mb-5 rounded-xl border border-amber/30 bg-amber-soft px-4 py-3 text-sm">{lang === "bn" ? RATES_SOURCE_BN : RATES_SOURCE_EN}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <table className="w-full text-left">
            <caption className="sr-only">{t("ratesTitle")}</caption>
            <thead className="bg-night text-on-night">
              <tr>
                <th scope="col" className="px-4 py-3 text-sm font-semibold">
                  {t("material")}
                </th>
                <th scope="col" className="px-4 py-3 text-right text-sm font-semibold">
                  {t("ratePerKg")}
                </th>
              </tr>
            </thead>
            <tbody>
              {MATERIAL_IDS.map((id, i) => {
                const m = MATERIALS[id];
                const width = id === "copper_brass" ? 100 : Math.round((m.ratePerKg[1] / maxRate) * 100);
                return (
                  <tr key={id} className={cn("border-b border-line last:border-0", i % 2 === 1 && "bg-paper/50")}>
                    <th scope="row" className="px-4 py-3 font-normal">
                      <div className="flex items-center gap-3">
                        <MaterialDot id={id} />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">{m[lang]}</div>
                          <div className="mt-1 h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-paper-3" aria-hidden="true">
                            <div className="h-full rounded-full" style={{ width: `${width}%`, background: m.color }} />
                          </div>
                        </div>
                      </div>
                    </th>
                    <td className="px-4 py-3 text-right font-display text-lg font-bold tabular whitespace-nowrap">
                      {formatTaka(m.ratePerKg[0], lang)}–{m.ratePerKg[1]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 font-display text-xl font-bold">{t("calcTitle")}</h2>
            <div className="flex flex-col gap-3">
              <select value={calcMat} onChange={(e) => setCalcMat(e.target.value as MaterialId)} aria-label={t("material")} className="h-12 rounded-xl border-2 border-line bg-card px-3 font-semibold">
                {MATERIAL_IDS.map((m) => (
                  <option key={m} value={m}>
                    {MATERIALS[m].emoji} {MATERIALS[m][lang]}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.5}
                  max={30}
                  step={0.5}
                  value={calcKg}
                  onChange={(e) => setCalcKg(parseFloat(e.target.value))}
                  className="flex-1 accent-[var(--scrap)]"
                  aria-label="kg"
                />
                <span className="w-16 text-right font-display text-xl font-bold tabular">{calcKg} kg</span>
              </label>
              <div className="rounded-2xl bg-night p-4 text-on-night">
                <div className="text-xs uppercase tracking-widest text-on-night/60">{t("worth")}</div>
                <div className="font-display text-3xl font-extrabold tabular">
                  {formatTaka(calcKg * lo, lang)} – {formatTaka(calcKg * hi, lang)}
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-display text-xl font-bold">{t("whatSells")}</h2>
            <ul className="space-y-2.5">
              {(["newspaper", "cardboard", "pet_bottle", "copper_brass", "ewaste"] as MaterialId[]).map((id) => (
                <li key={id} className="flex gap-3 text-sm">
                  <span aria-hidden="true">{MATERIALS[id].emoji}</span>
                  <span>
                    <b>{MATERIALS[id][lang]}:</b> {lang === "bn" ? MATERIALS[id].tipBn : MATERIALS[id].tipEn}
                  </span>
                </li>
              ))}
            </ul>
            <h3 className="mb-2 mt-5 font-bold text-danger">✕ {t("wontSell")}</h3>
            <ul className="space-y-1 text-sm text-ink-soft">
              {(lang === "bn" ? NOT_SELLABLE_BN : NOT_SELLABLE_EN).map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
