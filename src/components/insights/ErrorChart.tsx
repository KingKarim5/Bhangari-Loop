"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import type { AccuracyPoint } from "@/lib/calibration";
import { formatNum } from "@/lib/pricing";
import { cn } from "@/lib/utils";

/* Validated pairs — light (#3d6fb0 / #e8561c on #fffdf8) and dark (#6a96d8 / #f26b30 on #1b1814), all checks pass.
   Raw series also carries a dash pattern, so identity never relies on colour alone. */
const RAW = "var(--chart-raw)";
const CAL = "var(--scrap)";

const W = 640;
const H = 280;
const PAD = { top: 20, right: 118, bottom: 34, left: 44 };

export function ErrorChart({ points }: { points: AccuracyPoint[] }) {
  const { t, lang } = useT();
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);

  const n = points.length;
  const maxY = Math.max(20, ...points.map((p) => Math.max(p.errorPct, p.rawErrorPct)));
  const top = Math.ceil(maxY / 10) * 10;
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => PAD.top + ih - (v / top) * ih;
  const ticks = [0, top / 2, top];

  const path = (key: "errorPct" | "rawErrorPct") => points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p[key])}`).join(" ");

  const last = points[n - 1];
  // Keep the two end labels apart when the lines finish close together.
  let calLabelY = last ? y(last.errorPct) : 0;
  let rawLabelY = last ? y(last.rawErrorPct) : 0;
  if (Math.abs(calLabelY - rawLabelY) < 16) {
    const mid = (calLabelY + rawLabelY) / 2;
    const calBelow = last && last.errorPct <= last.rawErrorPct;
    calLabelY = mid + (calBelow ? 8 : -8);
    rawLabelY = mid + (calBelow ? -8 : 8);
  }

  const hp = hover !== null ? points[hover] : null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-4 text-sm" aria-label="Legend">
          <li className="flex items-center gap-2">
            <svg width="26" height="8" aria-hidden="true">
              <line x1="1" y1="4" x2="25" y2="4" stroke={RAW} strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
            </svg>
            {t("chartRaw")}
          </li>
          <li className="flex items-center gap-2">
            <svg width="26" height="8" aria-hidden="true">
              <line x1="1" y1="4" x2="25" y2="4" stroke={CAL} strokeWidth="2" strokeLinecap="round" />
            </svg>
            {t("chartCal")}
          </li>
        </ul>
        <button onClick={() => setTable((v) => !v)} className="rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-semibold hover:bg-paper-2" aria-pressed={table}>
          {table ? (lang === "bn" ? "চার্ট দেখুন" : "Show chart") : lang === "bn" ? "টেবিল দেখুন" : "Show table"}
        </button>
      </div>

      {table ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{t("chartTitle")}</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3 text-right">{lang === "bn" ? "অনুমান" : "Estimate"}</th>
                <th className="py-2 pr-3 text-right">{lang === "bn" ? "পাল্লা" : "Scale"}</th>
                <th className="py-2 pr-3 text-right">{t("chartRaw")}</th>
                <th className="py-2 text-right">{t("chartCal")}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p, i) => (
                <tr key={p.id} className="border-b border-line/60 tabular">
                  <td className="py-2 pr-3">
                    {i + 1}
                    {p.sample && <span className="ml-1 text-[10px] text-ink-soft">({t("sample")})</span>}
                  </td>
                  <td className="py-2 pr-3 text-right">{formatNum(p.estimateKg, lang)} kg</td>
                  <td className="py-2 pr-3 text-right">{formatNum(p.actualKg, lang)} kg</td>
                  <td className="py-2 pr-3 text-right">{p.rawErrorPct}%</td>
                  <td className="py-2 text-right font-semibold">{p.errorPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${t("chartTitle")}: ${points.map((p, i) => `${i + 1}: ${p.rawErrorPct}% → ${p.errorPct}%`).join(", ")}`}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" strokeDasharray={v === 0 ? undefined : "2 4"} />
                <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--ink-soft)" className="tabular">
                  {v}%
                </text>
              </g>
            ))}
            {points.map((p, i) => (
              <text key={p.id} x={x(i)} y={H - PAD.bottom + 18} textAnchor="middle" fontSize="11" fill="var(--ink-soft)" className="tabular">
                {i + 1}
              </text>
            ))}
            <text x={PAD.left + iw / 2} y={H - 2} textAnchor="middle" fontSize="11" fill="var(--ink-soft)">
              {lang === "bn" ? "পিকআপ (পুরনো → নতুন)" : "Pickup (oldest → newest)"}
            </text>

            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--ink-soft)" strokeWidth="1" opacity="0.5" />}

            <path d={path("rawErrorPct")} fill="none" stroke={RAW} strokeWidth="2" strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={path("errorPct")} fill="none" stroke={CAL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            {points.map((p, i) => (
              <g key={p.id}>
                <circle cx={x(i)} cy={y(p.rawErrorPct)} r={hover === i ? 5 : 4} fill={RAW} stroke="var(--card)" strokeWidth="2" />
                <circle cx={x(i)} cy={y(p.errorPct)} r={hover === i ? 5 : 4} fill={CAL} stroke="var(--card)" strokeWidth="2" />
              </g>
            ))}

            {last && (
              <>
                <text x={x(n - 1) + 10} y={rawLabelY} dy="0.32em" fontSize="12" fill="var(--ink-2)">
                  {t("chartRaw").split(" ").slice(0, 2).join(" ")} {last.rawErrorPct}%
                </text>
                <text x={x(n - 1) + 10} y={calLabelY} dy="0.32em" fontSize="12" fontWeight="700" fill="var(--ink)">
                  {t("chartCal").split(" ")[0]} {last.errorPct}%
                </text>
              </>
            )}

            {/* Hit targets: full-height columns, wider than the marks */}
            {points.map((p, i) => {
              const half = n <= 1 ? iw / 2 : iw / (n - 1) / 2;
              return (
                <rect
                  key={p.id}
                  x={x(i) - half}
                  y={PAD.top}
                  width={half * 2}
                  height={ih}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onTouchStart={() => setHover(i)}
                />
              );
            })}
          </svg>

          {hp && hover !== null && (
            <div
              className={cn("pointer-events-none absolute top-2 z-10 w-48 rounded-xl border border-line bg-card p-3 text-xs shadow-lg")}
              style={{ left: `${Math.min(78, Math.max(2, (x(hover) / W) * 100 - 12))}%` }}
              role="status"
            >
              <div className="mb-1 font-bold">
                {lang === "bn" ? "পিকআপ" : "Pickup"} {hover + 1}
                {hp.sample && <span className="ml-1 font-normal text-ink-soft">· {t("sample")}</span>}
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">{lang === "bn" ? "অনুমান → পাল্লা" : "Estimate → scale"}</span>
                <span className="tabular">
                  {formatNum(hp.estimateKg, lang)} → {formatNum(hp.actualKg, lang)} kg
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="flex items-center gap-1.5 text-ink-soft">
                  <span className="h-0.5 w-3" style={{ background: RAW }} /> {t("chartRaw")}
                </span>
                <span className="tabular">{hp.rawErrorPct}%</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-3" style={{ background: CAL }} /> {t("chartCal")}
                </span>
                <span className="tabular">{hp.errorPct}%</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
