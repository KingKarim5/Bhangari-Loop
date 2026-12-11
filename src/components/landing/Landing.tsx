"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import BlurText from "@/components/reactbits/BlurText";
import ClickSpark from "@/components/reactbits/ClickSpark";
import CountUp from "@/components/reactbits/CountUp";
import Magnet from "@/components/reactbits/Magnet";
import RotatingText from "@/components/reactbits/RotatingText";
import { Card, MaterialDot, Pill, SectionTitle, SparkIcon, buttonClass } from "@/components/kit";
import { Reveal, Spotlight, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { MATERIAL_IDS } from "@/lib/materials";
import { accuracySeries, meanError } from "@/lib/calibration";
import { useT, type TKey } from "@/lib/i18n";
import { MATERIALS, RATES_ARE_VERIFIED, type MaterialId } from "@/lib/materials";
import { formatTaka, verifiedTotal } from "@/lib/pricing";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

// WebGL background loads only in the browser, after the page is interactive.
const Threads = dynamic(() => import("@/components/reactbits/Threads"), { ssr: false });

export function Landing() {
  const { t, lang } = useT();
  const router = useRouter();

  function enter(role: "household" | "collector") {
    actions.setRole(role);
    router.push(role === "household" ? "/household" : "/collector");
  }

  return (
    <div>
      {/* ------------------------------ HERO ------------------------------ */}
      <section className="px-3 pt-3">
        <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-night text-on-night">
          <div className="absolute inset-0 -z-10 opacity-70" aria-hidden="true">
            <Threads color="#f4eee2" accentColor="#e8561c" amplitude={1.4} distance={0.35} lineCount={56} speed={0.35} angle={18} brightness={1.1} />
          </div>
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_30%,rgba(23,21,15,0.92),rgba(23,21,15,0.55)_55%,rgba(23,21,15,0.2))]" aria-hidden="true" />
          <div className="animate-drift absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full bg-scrap/30 blur-3xl" aria-hidden="true" />
          <div className="animate-drift absolute -bottom-28 right-10 -z-10 h-80 w-80 rounded-full bg-[#1d7a4c]/25 blur-3xl [animation-delay:-7s]" aria-hidden="true" />

          <div className="grid items-center gap-10 px-6 py-14 sm:px-10 md:py-20 lg:grid-cols-[1.25fr_1fr] lg:px-14">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-on-night/20 bg-on-night/5 px-3 py-1 text-xs font-semibold tracking-wide text-on-night/80">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-scrap opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-scrap" />
                </span>
                {t("heroKicker")}
              </div>
              <h1 className="font-display text-[2.35rem] font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.6rem]">
                <BlurText key={lang} text={t("heroTitle")} animateBy="words" delay={60} direction="bottom" className="flex flex-wrap" />
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-on-night/75">
                {lang === "en" ? (
                  <>
                    Snap a photo or just say it in Bangla. AI lists your{" "}
                    <RotatingText
                      texts={[t("rotPaper"), t("rotBottles"), t("rotCartons"), t("rotMetal")]}
                      mainClassName="inline-flex overflow-hidden rounded-md bg-scrap px-2 py-0.5 font-semibold text-white align-baseline"
                      rotationInterval={2200}
                      staggerDuration={0.02}
                    />
                    , the rate board prices it, and the collector&apos;s scale settles it — on a receipt you both keep.
                  </>
                ) : (
                  t("heroSub")
                )}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ClickSpark sparkColor={["#e8561c", "#f4eee2"]} sparkCount={10} sparkRadius={28}>
                  <Magnet padding={40} magnetStrength={4}>
                    <button onClick={() => enter("household")} className={buttonClass("accent", "xl", "w-full sm:w-auto")}>
                      <span aria-hidden="true">🏠</span> {t("tryHousehold")}
                    </button>
                  </Magnet>
                </ClickSpark>
                <ClickSpark sparkColor={["#f4eee2"]} sparkCount={8} sparkRadius={24}>
                  <button
                    onClick={() => enter("collector")}
                    className={buttonClass("outline", "xl", "w-full border-on-night/40 bg-transparent text-on-night hover:bg-on-night/10 sm:w-auto")}
                  >
                    <span aria-hidden="true">🛺</span> {t("tryCollector")}
                  </button>
                </ClickSpark>
              </div>
              <p className="mt-3 text-sm text-on-night/55">{t("noLogin")}</p>
            </div>

            <HeroReceipt />
          </div>
        </div>
      </section>

      <MaterialMarquee />

      {/* ----------------------------- PROBLEM ---------------------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <SectionTitle kicker="01" title={t("painTitle")} sub={t("painSub")} />
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["pain1t", "pain1", "৳?", "bg-scrap-soft text-scrap-deep", "rgba(232,86,28,0.18)", "from-scrap"],
              ["pain2t", "pain2", "⚖", "bg-amber-soft text-amber", "rgba(233,176,74,0.2)", "from-amber"],
              ["pain3t", "pain3", "⏰", "bg-tin/15 text-tin", "rgba(74,99,120,0.2)", "from-tin"],
              ["pain4t", "pain4", "🚶", "bg-scrap text-white", "rgba(242,107,48,0.25)", "from-leaf"],
            ] as [TKey, TKey, string, string, string, string][]
          ).map(([title, quote, icon, chip, glow, bar], i) => (
            <StaggerItem key={title} className="h-full list-none">
              <Spotlight color={glow} className="h-full rounded-2xl">
                <Card
                  className={cn(
                    "relative h-full overflow-hidden bg-card/80 p-5 transition-transform duration-300 hover:-translate-y-1",
                    i === 3 && "border-night bg-night/95 text-on-night",
                  )}
                >
                  <div className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r to-transparent", bar)} aria-hidden="true" />
                  <div className={cn("mb-4 grid h-11 w-11 place-items-center rounded-xl text-xl font-bold", chip)}>{icon}</div>
                  <h3 className="font-display text-lg font-bold">{t(title)}</h3>
                  <p className={cn("mt-2 text-[15px] leading-relaxed", i === 3 ? "text-on-night/75" : "text-ink-soft")}>{t(quote)}</p>
                </Card>
              </Spotlight>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ------------------------------ LOOP ------------------------------ */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <SectionTitle kicker="02" title={t("loopTitle")} />
        <LoopSteps />
      </section>

      {/* ------------------------- AI + IMPACT ---------------------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <Reveal>
          <ImpactBand />
        </Reveal>
      </section>

      {/* ---------------------------- RATES ------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle kicker="03" title={t("ratesTitle")} sub={t("ratesSub")} />
          <Link href="/rates" className={buttonClass("outline", "md", "mb-5")}>
            {t("navRates")} →
          </Link>
        </div>
        <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(["newspaper", "cardboard", "pet_bottle", "iron", "aluminium", "copper_brass"] as MaterialId[]).map((id) => (
            <StaggerItem key={id} className="list-none">
            <Card
              className="flex items-center gap-3 border-l-4 p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              style={{ borderLeftColor: MATERIALS[id].color }}
            >
              <MaterialDot id={id} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{MATERIALS[id][lang]}</div>
                <div className="text-xs text-ink-soft">{lang === "bn" ? "প্রতি কেজি" : "per kg"}</div>
              </div>
              <div className="font-display text-xl font-bold tabular">
                {formatTaka(MATERIALS[id].ratePerKg[0], lang)}–{MATERIALS[id].ratePerKg[1]}
              </div>
            </Card>
            </StaggerItem>
          ))}
        </Stagger>
        {!RATES_ARE_VERIFIED && (
          <p className="mt-3 text-xs text-ink-soft">
            <Pill tone="amber">{t("sample")}</Pill>{" "}
            {lang === "bn" ? "নমুনা দর — যাচাই করা হবে।" : "Sample rates — being verified with local collectors."}
          </p>
        )}
      </section>

      {/* ----------------------- BUILT vs PLANNED ------------------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <SectionTitle kicker="04" title={t("builtTitle")} />
        <Reveal className="grid gap-4 md:grid-cols-2">
          <Card className="bg-gradient-to-br from-leaf-soft/70 via-card to-card p-6">
            <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-leaf">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-leaf text-sm text-white">✓</span> {t("builtWorks")}
            </h3>
            <ul className="space-y-2">
              {(["w1", "w2", "w3", "w4", "w5", "w6", "w7"] as TKey[]).map((k) => (
                <li key={k} className="flex gap-2 text-[15px]">
                  <span className="text-leaf">●</span> {t(k)}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="border-dashed bg-paper-2/40 p-6">
            <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-ink-soft">
              <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-dashed border-ink-soft text-sm">…</span> {t("builtPlanned")}
            </h3>
            <ul className="space-y-2">
              {(["p1", "p2", "p3", "p4", "p5"] as TKey[]).map((k) => (
                <li key={k} className="flex gap-2 text-[15px] text-ink-soft">
                  <span>○</span> {t(k)}
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
      </section>
    </div>
  );
}

/** Slow ticker of materials and their per-kg rate range; pauses on hover. */
function MaterialMarquee() {
  const { lang } = useT();
  const row = MATERIAL_IDS.map((id) => (
    <span key={id} className="mx-2 inline-flex items-center gap-2 rounded-full border border-line bg-card/80 px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap shadow-sm">
      <span aria-hidden="true">{MATERIALS[id].emoji}</span>
      {MATERIALS[id][lang]}
      <span className="rounded-full px-2 py-0.5 text-xs font-bold tabular" style={{ background: `${MATERIALS[id].color}22`, color: "var(--ink)" }}>
        {formatTaka(MATERIALS[id].ratePerKg[0], lang)}–{MATERIALS[id].ratePerKg[1]}
      </span>
    </span>
  ));
  return (
    <div className="marquee relative mx-auto mt-6 max-w-7xl overflow-hidden py-1 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-hidden="true">
      <div className="marquee-track flex w-max">
        {row}
        {row}
      </div>
    </div>
  );
}

/** A tilted paper receipt that shows the whole idea in one glance. */
function HeroReceipt() {
  const { lang, t } = useT();
  const lines: [MaterialId, number, number][] = [
    ["newspaper", 5, 28],
    ["pet_bottle", 1.5, 30],
    ["cardboard", 3, 15],
  ];
  const total = lines.reduce((s, [, kg, r]) => s + kg * r, 0);
  return (
    <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:ml-auto" aria-hidden="true">
      <div className="absolute -right-3 -top-4 z-10 rotate-6 rounded-full bg-scrap px-3 py-1.5 text-xs font-bold text-white shadow-lg">
        <SparkIcon className="mr-1 inline h-3 w-3" />
        {lang === "bn" ? "ছবি থেকে তালিকা" : "Listed from a photo"}
      </div>
      <div className="paper-scope ticket animate-float rounded-2xl bg-paper p-6 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
        <div className="flex items-center justify-between border-b-2 border-dashed border-line pb-3">
          <div className="font-display text-lg font-extrabold">{t("receipt")}</div>
          <div className="text-xs text-ink-soft">#BL-0427</div>
        </div>
        <div className="space-y-2.5 py-4">
          {lines.map(([m, kg, rate]) => (
            <div key={m} className="flex items-center gap-3 text-sm">
              <MaterialDot id={m} className="h-8 w-8 text-base" />
              <div className="flex-1">
                <div className="font-semibold leading-tight">{MATERIALS[m][lang]}</div>
                <div className="text-xs text-ink-soft tabular">
                  {kg} kg × ৳{rate}
                </div>
              </div>
              <div className="font-semibold tabular">{formatTaka(kg * rate, lang)}</div>
            </div>
          ))}
        </div>
        <div className="flex items-end justify-between border-t-2 border-dashed border-line pt-3">
          <div className="text-sm text-ink-soft">{t("total")}</div>
          <div className="font-display text-3xl font-extrabold tabular">{formatTaka(total, lang)}</div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="stamp px-2 py-0.5 text-[11px] font-extrabold uppercase text-leaf">
            {lang === "bn" ? "পাল্লায় যাচাই" : "Scale verified"}
          </span>
          <span className="text-xs text-ink-soft">Rafiq · Merul Badda</span>
        </div>
      </div>
    </div>
  );
}

function LoopSteps() {
  const { t } = useT();
  const steps: [TKey, TKey, string, string][] = [
    ["loop1t", "loop1", "📷", "from-[#e8561c] to-[#f59e4b]"],
    ["loop2t", "loop2", "৳", "from-[#a46a00] to-[#e9b04a]"],
    ["loop3t", "loop3", "📍", "from-[#4a6378] to-[#7fa1bd]"],
    ["loop4t", "loop4", "⚖", "from-[#1d7a4c] to-[#3dba7d]"],
    ["loop5t", "loop5", "↻", "from-[#b83f0e] to-[#e8561c]"],
  ];
  return (
    <div className="relative">
      <Reveal
        className="absolute left-[38px] right-[10%] top-[38px] hidden h-1 origin-left rounded-full bg-[linear-gradient(90deg,#e8561c,#e9b04a,#7fa1bd,#3dba7d,#e8561c)] opacity-50 lg:block"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        aria-hidden="true"
      />
      <Stagger className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map(([title, body, icon, grad], i) => (
          <StaggerItem key={title} className="group relative list-none">
            <div
              className={cn(
                "relative z-10 mb-4 grid h-[76px] w-[76px] place-items-center rounded-full border-4 border-paper bg-gradient-to-br text-3xl font-bold text-white shadow-lg transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6",
                grad,
              )}
            >
              {icon}
            </div>
            <div className="text-xs font-bold uppercase tracking-widest text-scrap">0{i + 1}</div>
            <h3 className="font-display text-xl font-bold">{t(title)}</h3>
            <p className="mt-1 text-[15px] text-ink-soft">{t(body)}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}

function ImpactBand() {
  const { t } = useT();
  const { requests } = useAppState();
  const stats = useMemo(() => {
    const done = requests.filter((r) => r.status === "completed" && r.verified);
    const totals = done.reduce(
      (acc, r) => {
        const v = verifiedTotal(r.verified!);
        return { kg: acc.kg + v.kg, taka: acc.taka + v.taka };
      },
      { kg: 0, taka: 0 },
    );
    const series = accuracySeries(requests);
    const recent = series.slice(-4);
    return { count: done.length, kg: Math.round(totals.kg), taka: totals.taka, err: meanError(recent) };
  }, [requests]);

  return (
    <div className="grid gap-6 overflow-hidden rounded-[28px] border border-line bg-card p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-scrap-soft px-3 py-1 text-xs font-bold text-scrap-deep">
          <SparkIcon /> AI
        </div>
        <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight">{t("aiHonestTitle")}</h2>
        <p className="mt-3 text-ink-soft">{t("aiHonestSub")}</p>
        <Link href="/insights" className={buttonClass("primary", "md", "mt-6")}>
          {t("navInsights")} →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat value={stats.count} label={t("statPickups")} />
        <Stat value={stats.kg} label={t("statKg")} suffix=" kg" />
        <Stat value={stats.taka} label={t("statPaid")} prefix="৳" />
        <Stat value={stats.err} label={t("statError")} suffix="%" accent />
        <p className="col-span-2 text-xs text-ink-soft">
          {t("statsNote")}
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label, prefix, suffix, accent }: { value: number; label: string; prefix?: string; suffix?: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-2xl p-4", accent ? "bg-night text-on-night" : "bg-paper-2/70")}>
      <div className="font-display text-3xl font-extrabold tabular sm:text-4xl">
        {prefix}
        <CountUp to={value} separator="," duration={1.4} />
        {suffix}
      </div>
      <div className={cn("mt-1 text-sm", accent ? "text-on-night/70" : "text-ink-soft")}>{label}</div>
    </div>
  );
}
