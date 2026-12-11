"use client";

import { useT } from "@/lib/i18n";
import { MATERIALS } from "@/lib/materials";
import type { Reason } from "@/lib/matching";
import { formatNum, formatTaka } from "@/lib/pricing";
import { SLOTS } from "@/lib/slots";
import { cn } from "@/lib/utils";

/** Renders the plain-language reasons behind a match score. */
export function Reasons({ reasons, compact, forHousehold }: { reasons: Reason[]; compact?: boolean; forHousehold?: boolean }) {
  const { t, lang } = useT();
  const hh = !!forHousehold;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", compact && "gap-1")}>
      {reasons.map((r, i) => {
        let text = "";
        let good = true;
        let icon = "";
        switch (r.kind) {
          case "distance":
            text = t(hh ? "hhKm" : "rKm", { km: formatNum(r.km, lang) });
            good = r.km <= 2.5;
            icon = "📍";
            break;
          case "materials":
            if (r.matched.length === 0) {
              text = t(hh ? "hhMatNone" : "rMatNone");
              good = false;
            } else {
              const names = r.matched.slice(0, 2).map((m) => MATERIALS[m][lang].split(/[ (/]/)[0].toLowerCase());
              text = t(hh ? "hhMat" : "rMat", { list: names.join(lang === "bn" ? " ও " : " & ") + (r.matched.length > 2 ? "…" : "") });
              good = r.share >= 60;
            }
            icon = "♻";
            break;
          case "slot":
            text = t(r.fits ? (hh ? "hhSlotFit" : "rSlotFit") : hh ? "hhSlotNo" : "rSlotNo", { slot: SLOTS[r.slot][lang] });
            good = r.fits;
            icon = "🕔";
            break;
          case "value":
            text = t("rValue", { kg: formatNum(r.kgMid, lang), taka: formatTaka(r.takaMax, lang) });
            icon = "⚖";
            break;
          case "batch":
            text = t("rBatch", { n: r.count });
            icon = "🧺";
            break;
        }
        return (
          <li
            key={i}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium",
              r.kind === "batch" ? "bg-scrap text-white" : good ? "bg-leaf-soft text-leaf" : "bg-paper-2 text-ink-soft",
            )}
          >
            <span aria-hidden="true">{icon}</span>
            {text}
          </li>
        );
      })}
    </ul>
  );
}
