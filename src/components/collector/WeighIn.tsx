"use client";

import { useState } from "react";
import { Btn, MaterialDot } from "@/components/kit";
import { useT } from "@/lib/i18n";
import { MATERIALS, type MaterialId } from "@/lib/materials";
import { defaultRate, formatNum, formatTaka, rateIsFair, round1 } from "@/lib/pricing";
import { householdById } from "@/lib/seed";
import { actions } from "@/lib/store";
import type { PickupRequest, VerifiedLine } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Row {
  material: MaterialId;
  listed: string;
  kg: string;
  rate: string;
}

/** Collector enters what the scale shows. This becomes the receipt and trains the estimator. */
export function WeighIn({ request, onDone }: { request: PickupRequest; onDone: () => void }) {
  const { t, lang } = useT();
  const [rows, setRows] = useState<Row[]>(() => {
    const merged = new Map<MaterialId, { min: number; max: number }>();
    for (const i of request.items) {
      const prev = merged.get(i.material);
      merged.set(i.material, prev ? { min: prev.min + i.kgMin, max: prev.max + i.kgMax } : { min: i.kgMin, max: i.kgMax });
    }
    return [...merged.entries()].map(([material, kg]) => ({
      material,
      listed: `${round1(kg.min)}–${round1(kg.max)}`,
      kg: "",
      rate: String(defaultRate(material)),
    }));
  });

  const lines: VerifiedLine[] = rows
    .map((r) => ({ material: r.material, kg: round1(parseFloat(r.kg) || 0), ratePerKg: Math.round(parseFloat(r.rate) || 0) }))
    .filter((l) => l.kg > 0 && l.ratePerKg > 0);
  const total = lines.reduce((s, l) => s + l.kg * l.ratePerKg, 0);

  function set(idx: number, patch: Partial<Row>) {
    setRows((list) => list.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  return (
    <div>
      <p className="mb-4 text-sm text-ink-soft">
        {householdById(request.householdId).name} — {t("weighHint")}
      </p>
      <div className="mb-2 hidden grid-cols-[1fr_6rem_6rem_5.5rem] gap-2 px-1 text-xs font-bold uppercase tracking-wide text-ink-soft sm:grid">
        <span>{t("material")}</span>
        <span>{t("scaleKg")}</span>
        <span>{t("ratePerKg")}</span>
        <span className="text-right">৳</span>
      </div>
      <ul className="space-y-2">
        {rows.map((r, idx) => {
          const kg = parseFloat(r.kg) || 0;
          const rate = parseFloat(r.rate) || 0;
          const fair = rateIsFair(r.material, rate);
          return (
            <li key={r.material} className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-2xl border border-line bg-card p-3 sm:grid-cols-[1fr_6rem_6rem_5.5rem]">
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                <MaterialDot id={r.material} />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{MATERIALS[r.material][lang]}</div>
                  <div className="text-xs text-ink-soft">
                    {t("listed")}: {r.listed} kg
                  </div>
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                placeholder="0.0"
                value={r.kg}
                onChange={(e) => set(idx, { kg: e.target.value })}
                aria-label={`${MATERIALS[r.material][lang]} — ${t("scaleKg")}`}
                className="h-14 w-full rounded-xl border-2 border-ink/20 bg-paper px-3 text-center font-display text-2xl font-bold tabular focus:border-leaf"
              />
              <div>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={r.rate}
                  onChange={(e) => set(idx, { rate: e.target.value })}
                  aria-label={`${MATERIALS[r.material][lang]} — ${t("ratePerKg")}`}
                  className={cn("h-14 w-full rounded-xl border-2 bg-paper px-3 text-center text-lg font-semibold tabular", fair ? "border-line" : "border-danger text-danger")}
                />
              </div>
              <div className="col-span-2 text-right font-display text-lg font-bold tabular sm:col-span-1">{formatTaka(kg * rate, lang)}</div>
              {!fair && <div className="col-span-2 text-xs font-semibold text-danger sm:col-span-4">⚠ {t("outsideRange")} (৳{MATERIALS[r.material].ratePerKg.join("–")})</div>}
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-night p-4 text-on-night">
        <div>
          <div className="text-xs uppercase tracking-widest text-on-night/60">{t("payHousehold")}</div>
          <div className="font-display text-3xl font-extrabold tabular">{formatTaka(total, lang)}</div>
          <div className="text-xs text-on-night/60">{formatNum(lines.reduce((s, l) => s + l.kg, 0), lang)} kg</div>
        </div>
        <Btn
          variant="leaf"
          size="lg"
          disabled={lines.length === 0}
          onClick={() => {
            actions.completeRequest(request.id, lines);
            onDone();
          }}
        >
          ✓ {t("completePickup")}
        </Btn>
      </div>
    </div>
  );
}
