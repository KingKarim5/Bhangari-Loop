"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { Card, MaterialDot } from "@/components/kit";
import { workingDays, type DayEarnings } from "@/lib/earnings";
import { useT } from "@/lib/i18n";
import { MATERIAL_IDS, MATERIALS, type MaterialId } from "@/lib/materials";
import { defaultRate, formatNum, formatTaka } from "@/lib/pricing";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

/**
 * The collector's money for the day. Rendered in the browser only (it reads the
 * current date), loaded through next/dynamic with ssr: false.
 */
export default function EarningsCard({ collectorId }: { collectorId: string }) {
  const { t, lang } = useT();
  const state = useAppState();
  // Browser-only component, so reading the clock here is safe.
  const [now] = useState(() => Date.now());
  const { today, days } = useMemo(() => workingDays(state.requests, collectorId, now), [state.requests, collectorId, now]);

  // Which material leaves the collector the most per kg (from the rate board and sample shop rates).
  const best = useMemo(() => {
    let top: MaterialId = MATERIAL_IDS[0];
    let gap = -Infinity;
    for (const id of MATERIAL_IDS) {
      const g = MATERIALS[id].shopRatePerKg - defaultRate(id);
      if (g > gap) [top, gap] = [id, g];
    }
    return { id: top, gap };
  }, []);

  const dateLabel = new Date(now).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "long", day: "numeric", month: "short" });

  return (
    <Card className="relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-leaf/15 blur-3xl" aria-hidden="true" />
      <div className="relative flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[#1d7a4c] to-[#3dba7d] text-base text-white shadow">৳</span>
            {t("earnTitle")}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-ink-soft">{t("earnSub")}</p>
        </div>
        <span className="rounded-full bg-paper-2 px-3 py-1 text-xs font-semibold text-ink-soft">{dateLabel}</span>
      </div>

      <div className="relative mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label={t("earnPaid")} value={formatTaka(today.paid, lang)} note={t("earnPaidNote")} />
        <Stat label={t("earnShop")} value={formatTaka(today.shop, lang)} note={today.stops === 1 ? t("earnStopsOne", { kg: formatNum(today.kg, lang) }) : t("earnStops", { n: formatNum(today.stops, lang, 0), kg: formatNum(today.kg, lang) })} />
        <Stat label={t("earnKeep")} value={formatTaka(today.keep, lang)} hero />
      </div>

      {today.stops === 0 ? (
        <p className="relative mt-3 text-sm text-ink-soft">{t("earnNone")}</p>
      ) : (
        <ul className="relative mt-3 flex flex-wrap gap-1.5">
          {today.byMaterial.map((m) => (
            <li key={m.material} className="inline-flex items-center gap-1.5 rounded-lg bg-paper-2 py-1 pl-1 pr-2 text-xs font-semibold">
              <MaterialDot id={m.material} className="h-6 w-6 rounded-md text-sm" />
              {MATERIALS[m.material][lang]} · {formatNum(m.kg, lang)} kg · <span className="text-leaf">+{formatTaka(m.keep, lang)}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="relative mt-3 text-xs text-ink-soft">
        💡 {t("earnBest", { m: MATERIALS[best.id][lang], taka: formatTaka(best.gap, lang) })}
      </p>

      <WeekChart days={days} />

      <p className="relative mt-2 text-xs text-ink-soft">ⓘ {t("earnEstNote")}</p>
    </Card>
  );
}

function Stat({ label, value, note, hero }: { label: string; value: string; note?: string; hero?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4",
        hero ? "bg-gradient-to-br from-[#1d7a4c] to-[#2f9e66] text-white shadow-lg" : "bg-paper-2",
      )}
    >
      <div className={cn("text-xs font-semibold", hero ? "text-white/80" : "text-ink-soft")}>{label}</div>
      <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">{value}</div>
      {note && <div className={cn("mt-0.5 text-xs", hero ? "text-white/75" : "text-ink-soft")}>{note}</div>}
    </div>
  );
}

/** Single-series bar chart of what the collector kept on each working day. */
function WeekChart({ days }: { days: DayEarnings[] }) {
  const { t, lang } = useT();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.keep));
  const label = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" });
  };
  const anySample = days.some((d) => d.sample && !d.isToday);
  const anyEarlier = days.some((d) => !d.sample && !d.isToday);

  return (
    <figure className="relative mt-5">
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        {t("earnWeek")}
        <span className="flex items-center gap-3 text-xs font-medium text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-scrap" /> {t("earnToday")}
          </span>
          {anyEarlier && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-leaf" /> {t("earnEarlier")}
            </span>
          )}
          {anySample && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-leaf/45 bg-[repeating-linear-gradient(135deg,transparent_0_2px,rgba(255,255,255,0.55)_2px_4px)]" /> {t("sample")}
            </span>
          )}
        </span>
      </figcaption>

      <div className="flex h-36 items-end gap-2 border-b border-line pb-px" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => {
          const h = Math.max(d.keep > 0 ? 6 : 2, (d.keep / max) * 100);
          const showValue = d.isToday || hover === i;
          return (
            <div
              key={d.day}
              className="relative flex h-full flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${label(d.day)}: ${formatTaka(d.keep, lang)}${d.sample ? ` (${t("sample")})` : ""}`}
            >
              {showValue && (
                <span className="mb-1 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold text-paper shadow">
                  {formatTaka(d.keep, lang)}
                </span>
              )}
              <motion.div
                initial={reduce ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.6, delay: reduce ? 0 : i * 0.05, ease: "easeOut" }}
                style={{ height: `${h}%`, transformOrigin: "bottom" }}
                className={cn(
                  "w-full max-w-10 rounded-t-[4px]",
                  d.isToday ? "bg-scrap" : d.sample ? "bg-leaf/45 bg-[repeating-linear-gradient(135deg,transparent_0_3px,rgba(255,255,255,0.45)_3px_6px)]" : "bg-leaf",
                  hover === i && "brightness-110",
                )}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-2">
        {days.map((d) => (
          <div key={d.day} className={cn("flex-1 text-center text-[11px] text-ink-soft", d.isToday && "font-bold text-ink")}>
            {d.isToday ? t("earnToday") : label(d.day)}
          </div>
        ))}
      </div>

      <table className="sr-only">
        <caption>{t("earnWeek")}</caption>
        <thead>
          <tr>
            <th>{t("earnTableDay")}</th>
            <th>{t("earnPaid")}</th>
            <th>{t("earnShop")}</th>
            <th>{t("earnKeep")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{label(d.day)}</td>
              <td>{formatTaka(d.paid, lang)}</td>
              <td>{formatTaka(d.shop, lang)}</td>
              <td>{formatTaka(d.keep, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
