"use client";

import { useEffect, useMemo, useState } from "react";
import { BtnLink, Btn, Card, MaterialDot, Modal, Pill, SampleBadge, PageTitle } from "@/components/kit";
import { NewPickup } from "@/components/household/NewPickup";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Receipt } from "@/components/Receipt";
import { AREAS } from "@/lib/areas";
import { useT } from "@/lib/i18n";
import { estimateValue, formatTaka, verifiedTotal } from "@/lib/pricing";
import { collectorById, householdById } from "@/lib/seed";
import { SLOTS } from "@/lib/slots";
import { actions, useAppState } from "@/lib/store";
import type { PickupRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

export function HouseholdView() {
  const { t } = useT();
  const state = useAppState();
  const household = householdById(state.householdId);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [justBooked, setJustBooked] = useState<string | null>(null);

  useEffect(() => {
    if (state.role !== "household") actions.setRole("household");
  }, [state.role]);

  const mine = useMemo(
    () =>
      state.requests
        .filter((r) => r.householdId === household.id && r.status !== "cancelled")
        .sort((a, b) => b.createdAt - a.createdAt),
    [state.requests, household.id],
  );
  const receipt = mine.find((r) => r.id === receiptId);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="mb-6">
        <PageTitle icon="🏠" gradient="from-[#e8561c] to-[#f2a33a]" title={t("hhHello", { name: household.name })} sub={t("hhSub")} />
      </div>

      {justBooked && (
        <Card className="mb-5 flex flex-col gap-3 border-leaf/30 bg-leaf-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-semibold text-leaf">✓ {t("booked")}</div>
          <BtnLink href="/collector" variant="leaf" onClick={() => actions.setRole("collector")}>
            {t("bookedTry")} →
          </BtnLink>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="new-pickup">
          <h2 id="new-pickup" className="mb-3 font-display text-xl font-bold">
            {t("newPickup")}
          </h2>
          <NewPickup onBooked={(id) => setJustBooked(id)} />
        </section>

        <section aria-labelledby="my-pickups">
          <h2 id="my-pickups" className="mb-3 font-display text-xl font-bold">
            {t("myPickups")}
          </h2>
          {mine.length === 0 ? (
            <Card className="p-6 text-center text-ink-soft">{t("noPickups")}</Card>
          ) : (
            <Stagger className="space-y-3">
              {mine.map((r) => (
                <PickupCard key={r.id} request={r} highlight={r.id === justBooked} onReceipt={() => setReceiptId(r.id)} />
              ))}
            </Stagger>
          )}
        </section>
      </div>

      <Modal open={!!receipt} onClose={() => setReceiptId(null)} title={t("receipt")}>
        {receipt && <Receipt request={receipt} asHousehold />}
      </Modal>
    </div>
  );
}

function PickupCard({ request, highlight, onReceipt }: { request: PickupRequest; highlight?: boolean; onReceipt: () => void }) {
  const { t, lang } = useT();
  const value = estimateValue(request.items);
  const collector = collectorById(request.collectorId);
  const done = request.status === "completed" && request.verified;
  const paid = done ? verifiedTotal(request.verified!) : null;

  const statusTone = request.status === "completed" ? "leaf" : request.status === "accepted" ? "scrap" : "amber";
  const statusText =
    request.status === "accepted" ? t("st_accepted", { name: collector?.name ?? "" }) : t(`st_${request.status}` as "st_open");

  return (
    <StaggerItem layout>
      <Card className={cn("p-4 transition-shadow duration-300 hover:shadow-lg", highlight && "ring-2 ring-leaf")}>
        <div className="flex items-start gap-3">
          {request.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={request.thumbnail} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-line" />
          ) : (
            <div className="flex -space-x-2">
              {request.items.slice(0, 2).map((i) => (
                <MaterialDot key={i.id} id={i.material} className="ring-2 ring-card" />
              ))}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Pill tone={statusTone}>{statusText}</Pill>
              <SampleBadge sample={request.sample} />
            </div>
            <div className="mt-1.5 text-sm text-ink-soft">
              {t(request.day)} · {SLOTS[request.slot][lang]} · {AREAS[request.area][lang]}
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-lg font-bold tabular">
              {paid ? formatTaka(paid.taka, lang) : `${formatTaka(value.min, lang)}–${value.max}`}
            </div>
            <div className="text-[11px] text-ink-soft">{paid ? t("st_completed") : t("worth")}</div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="truncate text-xs text-ink-soft">
            {request.items.map((i) => `${i.kgMin}–${i.kgMax} kg`).join(" · ")}
          </div>
          <div className="flex gap-2">
            {request.status === "open" && !request.sample && (
              <Btn size="sm" variant="ghost" onClick={() => actions.cancelRequest(request.id)}>
                {t("cancel")}
              </Btn>
            )}
            {done && (
              <Btn size="sm" variant={request.receiptConfirmed ? "outline" : "accent"} onClick={onReceipt}>
                🧾 {t("viewReceipt")}
                {!request.receiptConfirmed && !request.disputed && <span className="ml-1 h-2 w-2 rounded-full bg-white" />}
              </Btn>
            )}
          </div>
        </div>
      </Card>
    </StaggerItem>
  );
}
