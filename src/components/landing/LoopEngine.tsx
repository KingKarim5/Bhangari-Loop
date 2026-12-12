"use client";

import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import CountUp from "@/components/reactbits/CountUp";
import { useT, type TKey } from "@/lib/i18n";
import { MATERIALS, type MaterialId } from "@/lib/materials";
import { cn } from "@/lib/utils";

/**
 * "The Loop Engine": every working feature sits on a ring. A comet of light
 * sweeps around it, and the centre plays a small animated demo of the step it
 * reaches. Tapping a step jumps there; "Try it live" opens the real page.
 */

type Feature = { title: TKey; body: TKey; icon: string; color: string; href: string; Demo: () => ReactNode };

const FEATURES: Feature[] = [
  { title: "le1t", body: "le1", icon: "📷", color: "#e8561c", href: "/household", Demo: PhotoDemo },
  { title: "le2t", body: "le2", icon: "🎙", color: "#f59e4b", href: "/household", Demo: VoiceDemo },
  { title: "le3t", body: "le3", icon: "৳", color: "#e9b04a", href: "/rates", Demo: RateDemo },
  { title: "le4t", body: "le4", icon: "🗓", color: "#4fb3bf", href: "/household", Demo: SlotDemo },
  { title: "le5t", body: "le5", icon: "🎯", color: "#7fa1bd", href: "/collector", Demo: MatchDemo },
  { title: "le6t", body: "le6", icon: "🏙", color: "#5b8def", href: "/collector", Demo: SkylineDemo },
  { title: "le7t", body: "le7", icon: "🧾", color: "#c9a66b", href: "/collector", Demo: ReceiptDemo },
  { title: "le8t", body: "le8", icon: "🧠", color: "#9b8cff", href: "/insights", Demo: LearnDemo },
  { title: "le9t", body: "le9", icon: "💰", color: "#3dba7d", href: "/collector", Demo: EarnDemo },
];
const N = FEATURES.length;
const STEP_MS = 3800;
/** Ring radius as a percentage of the ring box. */
const R = 46;

export function LoopEngine() {
  const { t, lang } = useT();
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.35 });
  // `step` only ever increases, so the comet always travels clockwise.
  const [step, setStep] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [paused, setPaused] = useState(false);
  const active = step % N;
  const running = inView && !hovering && !paused && !reduce;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setStep((s) => s + 1), STEP_MS);
    return () => window.clearInterval(id);
  }, [running]);

  const go = (i: number) => setStep((s) => s + ((i - (s % N) + N) % N));
  const f = FEATURES[active];

  return (
    <div
      ref={root}
      className="relative isolate overflow-hidden rounded-[28px] border border-on-night/10 bg-night px-4 pb-10 pt-10 text-on-night sm:px-10"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovering(true)}
      onPointerLeave={() => setHovering(false)}
    >
      {/* backdrop: dotted grid + slowly turning aurora */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(rgba(244,238,226,0.09)_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden="true" />
      <div className="absolute left-1/2 top-[58%] -z-10 aspect-square w-[min(120%,900px)] -translate-x-1/2 -translate-y-1/2 opacity-40 blur-3xl" aria-hidden="true">
        <div className="h-full w-full animate-[spin_40s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,#e8561c,#e9b04a,#4fb3bf,#5b8def,#9b8cff,#3dba7d,#e8561c)] motion-reduce:animate-none" />
      </div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(23,21,15,0.35),rgba(23,21,15,0.92)_70%)]" aria-hidden="true" />

      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-scrap to-[#f2a33a] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white shadow-sm">04</div>
        <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          {t("builtTitle")}
        </h2>
        <p className="mt-3 text-on-night/70">{t("builtSub")}</p>
      </div>

      <div className="relative mx-auto mt-8 w-full max-w-[640px]">
        {/* ---------------- the ring ---------------- */}
        <div className="relative mx-auto aspect-square w-full max-w-[360px] sm:max-w-[640px]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(244,238,226,0.14)" strokeWidth="0.35" strokeDasharray="0.6 1.4" />
            <circle cx="50" cy="50" r={R - 7} fill="none" stroke="rgba(244,238,226,0.06)" strokeWidth="0.25" />
          </svg>

          {/* comet: a fading arc + bright head that rotates to the active step */}
          <motion.div
            className="pointer-events-none absolute inset-0"
            animate={{ rotate: (step * 360) / N }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 40, damping: 14 }}
            aria-hidden="true"
          >
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(from ${-100}deg, transparent 0deg, ${f.color} 100deg, transparent 100.5deg)`,
                mask: `radial-gradient(circle closest-side, transparent ${R * 2 - 1.6}%, #000 ${R * 2 - 0.8}%, #000 ${R * 2 + 0.8}%, transparent ${R * 2 + 1.6}%)`,
                WebkitMask: `radial-gradient(circle closest-side, transparent ${R * 2 - 1.6}%, #000 ${R * 2 - 0.8}%, #000 ${R * 2 + 0.8}%, transparent ${R * 2 + 1.6}%)`,
                transition: "background 0.6s",
              }}
            />
            <div
              className="absolute left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
              style={{ top: `${50 - R}%`, boxShadow: `0 0 18px 6px ${f.color}, 0 0 40px 14px ${f.color}66` }}
            />
          </motion.div>

          {/* phones: the active step's icon fills the empty centre */}
          <div className="absolute inset-0 grid place-items-center sm:hidden" aria-hidden="true">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.3 }}
                className="text-center"
              >
                <div className="text-5xl" style={{ filter: `drop-shadow(0 0 18px ${f.color})` }}>{f.icon}</div>
                <div className="mt-1 text-xs font-bold tracking-[0.2em]" style={{ color: f.color }}>
                  {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* step nodes */}
          {FEATURES.map((feat, i) => {
            const a = (i / N) * Math.PI * 2 - Math.PI / 2;
            const x = 50 + R * Math.cos(a);
            const y = 50 + R * Math.sin(a);
            const on = i === active;
            const below = Math.sin(a) > 0.2;
            return (
              <button
                key={feat.title}
                type="button"
                onClick={() => go(i)}
                aria-pressed={on}
                aria-label={t(feat.title)}
                className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <motion.span
                  animate={{ scale: on ? 1.18 : 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className={cn(
                    "grid h-10 w-10 place-items-center rounded-full border text-lg font-bold transition-colors duration-500 sm:h-14 sm:w-14 sm:text-2xl",
                    on ? "border-transparent text-white" : "border-on-night/20 bg-night/90 text-on-night/80 group-hover:border-on-night/50 group-focus-visible:border-on-night",
                  )}
                  style={on ? { background: feat.color, boxShadow: `0 0 0 6px ${feat.color}33, 0 0 30px 4px ${feat.color}88` } : undefined}
                >
                  {feat.icon}
                </motion.span>
                <span
                  className={cn(
                    "pointer-events-none absolute left-1/2 hidden w-28 -translate-x-1/2 text-center text-xs font-semibold leading-tight transition-opacity duration-300 lg:block",
                    below ? "top-full mt-2" : "bottom-full mb-2",
                    on ? "text-on-night opacity-100" : "text-on-night/50 group-hover:opacity-100",
                  )}
                >
                  {t(feat.title)}
                </span>
              </button>
            );
          })}
        </div>

        {/* ---------------- the stage (centre on large screens, below on phones) ---------------- */}
        <div className="relative z-20 mx-auto mt-6 w-full max-w-sm sm:absolute sm:left-1/2 sm:top-1/2 sm:mt-0 sm:w-[300px] sm:-translate-x-1/2 sm:-translate-y-1/2 lg:w-[330px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="rounded-3xl border border-on-night/12 bg-[#1f1b15]/85 p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-md"
              style={{ boxShadow: `0 30px 80px -20px rgba(0,0,0,0.8), inset 0 1px 0 0 ${f.color}55` }}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em]">
                <span style={{ color: f.color }}>
                  {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                </span>
                <span className="inline-flex items-center gap-1.5 text-on-night/50">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3dba7d]" /> {lang === "bn" ? "চালু" : "Live"}
                </span>
              </div>
              <div className="mt-3 h-[118px] overflow-hidden rounded-2xl bg-black/30 ring-1 ring-on-night/10 [contain:strict]">
                <f.Demo />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold leading-snug">{t(f.title)}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-on-night/65">{t(f.body)}</p>
              <Link
                href={f.href}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold text-night transition hover:brightness-110"
                style={{ background: f.color }}
              >
                {t("builtTry")} <span aria-hidden="true">→</span>
              </Link>
              {/* progress bar for the auto-advance */}
              <div className="mt-3 h-0.5 overflow-hidden rounded-full bg-on-night/10">
                {running && (
                  <motion.div
                    key={step}
                    className="h-full origin-left"
                    style={{ background: f.color }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: STEP_MS / 1000, ease: "linear" }}
                  />
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3 text-xs text-on-night/50 lg:mt-14">
        <span>{t("builtHint")}</span>
        {!reduce && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-full border border-on-night/20 px-2.5 py-1 font-semibold text-on-night/70 hover:bg-on-night/10"
          >
            {paused ? `▶ ${t("builtPlay")}` : `❚❚ ${t("builtPause")}`}
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Mini demos. Each fills a 118px-tall stage and loops on its own.    */
/* ------------------------------------------------------------------ */

function useLangText() {
  const { lang } = useT();
  return { lang, L: (en: string, bn: string) => (lang === "bn" ? bn : en) };
}

function Chip({ id, kg, delay }: { id: MaterialId; kg: string; delay: number }) {
  const { lang } = useT();
  return (
    <motion.span
      initial={{ opacity: 0, y: 8, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 260, damping: 18 }}
      className="inline-flex items-center gap-1 rounded-full bg-on-night/10 px-2 py-0.5 text-[11px] font-semibold"
    >
      <span aria-hidden="true">{MATERIALS[id].emoji}</span>
      {MATERIALS[id][lang]} · {kg}
    </motion.span>
  );
}

function PhotoDemo() {
  return (
    <div className="relative flex h-full gap-3 p-3">
      <div className="relative grid w-[92px] shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-[#3a2f22] to-[#221c15] text-3xl">
        <span aria-hidden="true">📰📦<br />🧴🥫</span>
        <motion.div
          className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-[#e8561c]/60 to-transparent"
          initial={{ top: "-30%" }}
          animate={{ top: ["-30%", "100%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-1 rounded-lg border border-dashed border-[#e8561c]/70" />
      </div>
      <div className="flex flex-col justify-center gap-1.5">
        <Chip id="newspaper" kg="4–6 kg" delay={0.5} />
        <Chip id="cardboard" kg="2–3 kg" delay={0.9} />
        <Chip id="pet_bottle" kg="1–2 kg" delay={1.3} />
      </div>
    </div>
  );
}

function VoiceDemo() {
  const bars = [0.4, 0.8, 0.5, 1, 0.6, 0.9, 0.3, 0.7, 1, 0.5, 0.8, 0.4, 0.9, 0.6];
  const text = "৫ কেজি পুরনো পেপার আর কিছু বোতল…";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-3">
      <div className="flex items-center gap-3">
        <span className="relative grid h-9 w-9 place-items-center rounded-full bg-[#f59e4b] text-base">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#f59e4b]/50 motion-reduce:animate-none" />
          <span className="relative" aria-hidden="true">🎙</span>
        </span>
        <div className="flex h-8 items-center gap-[3px]">
          {bars.map((b, i) => (
            <motion.span
              key={i}
              className="w-[3px] rounded-full bg-[#f59e4b]"
              animate={{ height: [`${b * 30}%`, `${(1.1 - b) * 100}%`, `${b * 100}%`] }}
              transition={{ duration: 0.9, repeat: Infinity, repeatType: "mirror", delay: i * 0.05 }}
            />
          ))}
        </div>
      </div>
      <div className="text-sm text-on-night/90">
        {text.split("").map((c, i) => (
          <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.045 }}>
            {c}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

function RateDemo() {
  const { lang, L } = useLangText();
  const rows: [MaterialId, number][] = [
    ["newspaper", 5],
    ["pet_bottle", 2],
  ];
  const lo = rows.reduce((s, [m, kg]) => s + kg * MATERIALS[m].ratePerKg[0], 0);
  const hi = rows.reduce((s, [m, kg]) => s + kg * MATERIALS[m].ratePerKg[1], 0);
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 px-4 text-[12px]">
      {rows.map(([m, kg], i) => (
        <motion.div key={m} className="flex justify-between text-on-night/75" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.25 }}>
          <span>
            {MATERIALS[m].emoji} {MATERIALS[m][lang]} · {kg} kg
          </span>
          <span>
            ৳{MATERIALS[m].ratePerKg[0]}–{MATERIALS[m].ratePerKg[1]}/kg
          </span>
        </motion.div>
      ))}
      <div className="mt-1 flex items-end justify-between border-t border-dashed border-on-night/20 pt-1.5">
        <span className="text-on-night/60">{L("You should get", "আপনার পাওনা")}</span>
        <span className="font-display text-2xl font-extrabold text-[#e9b04a]">
          ৳<CountUp to={lo} duration={1} trigger="load" />–<CountUp to={hi} duration={1.2} trigger="load" />
        </span>
      </div>
    </div>
  );
}

function SlotDemo() {
  const { L } = useLangText();
  const slots = ["11–1", "3–5", "5–7"];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-4">
      <div className="flex gap-1.5 text-[11px] font-semibold">
        <span className="rounded-full bg-on-night px-2.5 py-0.5 text-night">{L("Today", "আজ")}</span>
        <span className="rounded-full bg-on-night/10 px-2.5 py-0.5 text-on-night/70">{L("Tomorrow", "কাল")}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {slots.map((s, i) => (
          <motion.div
            key={s}
            className="relative rounded-xl border border-on-night/15 py-2 text-center text-sm font-bold"
            animate={i === 1 ? { backgroundColor: ["rgba(79,179,191,0)", "rgba(79,179,191,1)"], color: ["#f4eee2", "#17150f"] } : {}}
            transition={{ delay: 0.8, duration: 0.3 }}
          >
            {s}
            {i === 1 && (
              <motion.span
                className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-on-night text-[11px] text-night"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1.1, type: "spring", stiffness: 400, damping: 14 }}
              >
                ✓
              </motion.span>
            )}
          </motion.div>
        ))}
      </div>
      <div className="text-[11px] text-on-night/55">{L("PM · Merul Badda", "বিকাল · মেরুল বাড্ডা")}</div>
    </div>
  );
}

function MatchDemo() {
  const { L } = useLangText();
  const c = 2 * Math.PI * 22;
  const reasons = [L("📍 0.5 km away", "📍 ০.৫ কিমি দূরে"), L("♻ Buys newspaper", "♻ পেপার কেনেন"), L("🕔 Fits 5–7 PM", "🕔 ৫–৭টায় মেলে")];
  return (
    <div className="flex h-full items-center gap-3 px-4">
      <div className="relative h-[64px] w-[64px] shrink-0">
        <svg viewBox="0 0 50 50" className="h-full w-full -rotate-90">
          <circle cx="25" cy="25" r="22" fill="none" stroke="rgba(244,238,226,0.12)" strokeWidth="4" />
          <motion.circle
            cx="25" cy="25" r="22" fill="none" stroke="#3dba7d" strokeWidth="4" strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - 0.86) }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-lg font-extrabold">
          <CountUp to={86} duration={1.2} trigger="load" />
        </span>
      </div>
      <div className="flex flex-col gap-1">
        {reasons.map((r, i) => (
          <motion.span key={r} className="w-fit rounded-full bg-[#3dba7d]/15 px-2 py-0.5 text-[11px] font-semibold text-[#7fe0ae]" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.25 }}>
            {r}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

function SkylineDemo() {
  // Billboard towers standing on a tilted isometric floor.
  const towers: { x: number; y: number; parts: [MaterialId, number][] }[] = [
    { x: 26, y: 30, parts: [["newspaper", 26], ["pet_bottle", 12]] },
    { x: 66, y: 24, parts: [["cardboard", 18], ["iron", 14]] },
    { x: 44, y: 66, parts: [["aluminium", 10], ["copper_brass", 8], ["newspaper", 14]] },
    { x: 78, y: 70, parts: [["glass", 16]] },
  ];
  return (
    <div className="grid h-full place-items-center [perspective:420px]">
      <div
        className="relative h-[150px] w-[150px] rounded-md [transform-style:preserve-3d]"
        style={{
          transform: "translateY(34px) rotateX(58deg) rotateZ(-38deg)",
          background: "linear-gradient(rgba(91,141,239,0.25) 1px, transparent 1px) 0 0/20px 20px, linear-gradient(90deg, rgba(91,141,239,0.25) 1px, transparent 1px) 0 0/20px 20px, rgba(91,141,239,0.08)",
        }}
      >
        {towers.map((tw, i) => {
          const h = tw.parts.reduce((s, [, v]) => s + v * 1.5, 0);
          return (
            <div key={i} className="absolute [transform-style:preserve-3d]" style={{ left: `${tw.x}%`, top: `${tw.y}%` }}>
              <div className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-black/40 blur-[2px]" />
              <div
                className="absolute"
                style={{ width: 16, height: h, left: -8, top: -h, transformOrigin: "50% 100%", transform: "rotateZ(38deg) rotateX(-58deg)" }}
              >
                <motion.div
                  className="flex h-full w-full flex-col-reverse overflow-hidden rounded-t-[2px] shadow-[inset_-4px_0_0_rgba(0,0,0,0.25)]"
                  style={{ transformOrigin: "50% 100%" }}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ delay: 0.2 + i * 0.18, type: "spring", stiffness: 120, damping: 12 }}
                >
                  {tw.parts.map(([m, v]) => (
                    <div key={m} style={{ height: v * 1.5, background: MATERIALS[m].color }} className="border-t border-black/20" />
                  ))}
                </motion.div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReceiptDemo() {
  const { L } = useLangText();
  return (
    <div className="relative flex h-full justify-center">
      <div className="absolute inset-x-8 top-2 h-2 rounded-full bg-black/60" />
      <motion.div
        className="paper-scope relative mt-3 w-[170px] rounded-b-lg bg-[#f4eee2] px-3 pb-2 pt-2 text-[11px] text-[#17150f] shadow-lg"
        initial={{ y: -110 }}
        animate={{ y: 0 }}
        transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="flex justify-between"><span>📰 6.2 kg × ৳28</span><b>৳174</b></div>
        <div className="flex justify-between"><span>🧴 1.8 kg × ৳30</span><b>৳54</b></div>
        <div className="mt-1 flex justify-between border-t border-dashed border-[#17150f]/30 pt-1 font-bold"><span>{L("Total", "মোট")}</span><span>৳228</span></div>
        <motion.span
          className="absolute -right-3 bottom-1 rotate-[-12deg] rounded border-2 border-[#1d7a4c] px-1.5 text-[10px] font-extrabold uppercase text-[#1d7a4c]"
          initial={{ scale: 2.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.1, type: "spring", stiffness: 500, damping: 16 }}
        >
          {L("Scale verified", "পাল্লায় যাচাই")}
        </motion.span>
      </motion.div>
    </div>
  );
}

function LearnDemo() {
  const { lang, L } = useLangText();
  const rows: [MaterialId, number, number][] = [
    ["newspaper", 62, 78],
    ["cardboard", 80, 60],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-4 text-[11px]">
      {rows.map(([m, guess, scale], i) => (
        <div key={m}>
          <div className="mb-1 flex justify-between text-on-night/70">
            <span>{MATERIALS[m].emoji} {MATERIALS[m][lang]}</span>
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 + i * 0.2 }} className="font-semibold text-[#b9b0ff]">
              {L("corrected ✓", "ঠিক হলো ✓")}
            </motion.span>
          </div>
          <div className="relative h-2.5 rounded-full bg-on-night/10">
            <div className="absolute inset-y-0 w-0.5 bg-on-night" style={{ left: `${scale}%` }} title="scale" />
            <motion.div
              className="h-full rounded-full bg-[#9b8cff]"
              initial={{ width: `${guess}%` }}
              animate={{ width: [`${guess}%`, `${guess}%`, `${scale}%`] }}
              transition={{ duration: 1.6, times: [0, 0.4, 1], delay: i * 0.2, ease: "easeInOut" }}
            />
          </div>
        </div>
      ))}
      <div className="flex gap-3 text-on-night/50">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#9b8cff]" />{L("AI guess", "এআই অনুমান")}</span>
        <span><span className="mr-1 inline-block h-2 w-0.5 bg-on-night" />{L("Scale", "পাল্লা")}</span>
      </div>
    </div>
  );
}

function EarnDemo() {
  const { L } = useLangText();
  const bars = [40, 70, 30, 60, 50, 85, 65];
  return (
    <div className="flex h-full items-center gap-4 px-4">
      <div>
        <div className="text-[11px] text-on-night/55">{L("You keep today", "আজ আপনার লাভ")}</div>
        <div className="font-display text-3xl font-extrabold text-[#3dba7d]">
          ৳<CountUp to={312} duration={1.4} trigger="load" />
        </div>
        <div className="text-[10px] text-on-night/40">{L("estimate", "আনুমানিক")}</div>
      </div>
      <div className="flex h-[70px] flex-1 items-end gap-1">
        {bars.map((b, i) => (
          <motion.div
            key={i}
            className={cn("flex-1 rounded-t-[3px]", i === bars.length - 1 ? "bg-[#e8561c]" : "bg-[#3dba7d]/60")}
            style={{ height: `${b}%`, transformOrigin: "bottom" }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 160, damping: 16 }}
          />
        ))}
      </div>
    </div>
  );
}
