"use client";

import { Btn, MaterialDot, SampleBadge } from "@/components/kit";
import { AREAS } from "@/lib/areas";
import { useT } from "@/lib/i18n";
import { MATERIALS } from "@/lib/materials";
import { formatNum, formatTaka, rateIsFair, verifiedTotal } from "@/lib/pricing";
import { collectorById, householdById } from "@/lib/seed";
import { actions } from "@/lib/store";
import type { PickupRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Receipt({ request, asHousehold }: { request: PickupRequest; asHousehold?: boolean }) {
  const { t, lang } = useT();
  if (!request.verified) return null;
  const total = verifiedTotal(request.verified);
  const collector = collectorById(request.collectorId);
  const household = householdById(request.householdId);
  const estTotal = request.estimate ? Object.values(request.estimate.kgByMaterial).reduce<number>((s, v) => s + (v ?? 0), 0) : null;
  const diffPct = estTotal && total.kg ? Math.round(((estTotal - total.kg) / total.kg) * 100) : null;
  const when = request.completedAt
    ? new Date(request.completedAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", { dateStyle: "medium", timeStyle: "short" })
    : "";

  return (
    <div>
      <div className="paper-scope ticket rounded-2xl bg-card p-5 shadow-sm ring-1 ring-line">
        <div className="flex items-start justify-between border-b-2 border-dashed border-line pb-3">
          <div>
            <div className="font-display text-lg font-extrabold">{t("brand")}</div>
            <div className="text-xs text-ink-soft">#{request.id.slice(-6).toUpperCase()} · {when}</div>
          </div>
          <SampleBadge sample={request.sample} />
        </div>
        <div className="grid grid-cols-2 gap-2 border-b-2 border-dashed border-line py-3 text-sm">
          <div>
            <div className="text-xs text-ink-soft">{t("household")}</div>
            <div className="font-semibold">
              {household.name} · {AREAS[request.area][lang]}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-ink-soft">{t("collector")}</div>
            <div className="font-semibold">{collector?.name ?? "—"}</div>
          </div>
        </div>
        <ul className="space-y-2 py-3">
          {request.verified.map((l) => (
            <li key={l.material} className="flex items-center gap-3 text-sm">
              <MaterialDot id={l.material} className="h-8 w-8 text-base" />
              <div className="flex-1">
                <div className="font-semibold leading-tight">{MATERIALS[l.material][lang]}</div>
                <div className={cn("text-xs tabular", rateIsFair(l.material, l.ratePerKg) ? "text-ink-soft" : "font-semibold text-danger")}>
                  {formatNum(l.kg, lang)} kg × ৳{l.ratePerKg}
                  {!rateIsFair(l.material, l.ratePerKg) && ` · ${t("outsideRange")}`}
                </div>
              </div>
              <div className="font-semibold tabular">{formatTaka(l.kg * l.ratePerKg, lang)}</div>
            </li>
          ))}
        </ul>
        <div className="flex items-end justify-between border-t-2 border-dashed border-line pt-3">
          <div className="text-sm text-ink-soft">
            {t("total")} · {formatNum(total.kg, lang)} kg
          </div>
          <div className="font-display text-3xl font-extrabold tabular">{formatTaka(total.taka, lang)}</div>
        </div>

        {estTotal !== null && diffPct !== null && request.estimate?.byModel && (
          <div className="mt-3 rounded-xl bg-paper-2 px-3 py-2 text-xs text-ink-2">
            <b>{t("estVsActual")}:</b> {formatNum(estTotal, lang)} kg → {formatNum(total.kg, lang)} kg (
            {diffPct > 0 ? "+" : ""}
            {diffPct}%)
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-2">
          {request.receiptConfirmed ? (
            <span className="stamp px-2 py-0.5 text-[11px] font-extrabold uppercase text-leaf">{t("confirmed")}</span>
          ) : request.disputed ? (
            <span className="stamp px-2 py-0.5 text-[11px] font-extrabold uppercase text-danger">{t("disputed")}</span>
          ) : (
            <span className="text-xs text-ink-soft">{t("awaitingConfirm")}</span>
          )}
        </div>
      </div>

      <div className="no-print mt-4 flex flex-wrap gap-2">
        {asHousehold && !request.receiptConfirmed && (
          <>
            <Btn variant="leaf" onClick={() => actions.confirmReceipt(request.id)}>
              ✓ {t("confirmReceipt")}
            </Btn>
            {!request.disputed && (
              <Btn variant="danger" onClick={() => actions.disputeReceipt(request.id)}>
                {t("dispute")}
              </Btn>
            )}
          </>
        )}
        <Btn variant="ghost" onClick={() => window.print()}>
          🖨 {t("print")}
        </Btn>
      </div>
    </div>
  );
}
