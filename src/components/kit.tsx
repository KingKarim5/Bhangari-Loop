"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MATERIALS, type MaterialId } from "@/lib/materials";
import { useT } from "@/lib/i18n";
import { dismissToast, useToasts } from "@/lib/toast";

type Variant = "primary" | "accent" | "ghost" | "outline" | "leaf" | "danger";
type Size = "sm" | "md" | "lg" | "xl";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink-2 shadow-[0_2px_0_0_#000]",
  accent: "bg-scrap text-white hover:bg-scrap-deep shadow-[0_2px_0_0_var(--scrap-deep)]",
  ghost: "bg-transparent text-ink hover:bg-paper-2",
  outline: "bg-card text-ink border-2 border-ink hover:bg-paper-2",
  leaf: "bg-leaf text-white dark:text-[#04140b] hover:brightness-110 shadow-[0_2px_0_0_#0f4a2d]",
  danger: "bg-card text-danger border-2 border-danger/40 hover:bg-danger/5",
};
const SIZES: Record<Size, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-[15px] gap-2",
  lg: "h-13 px-5 text-base gap-2",
  xl: "h-16 px-6 text-lg gap-3",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center rounded-xl font-semibold transition active:translate-y-px disabled:opacity-45 disabled:pointer-events-none select-none",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Btn({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function BtnLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-2xl border border-line bg-card shadow-[var(--shadow-card)] transition-colors", className)}
      {...props}
    />
  );
}

type Tone = "ink" | "scrap" | "leaf" | "amber" | "tin" | "muted";
const TONES: Record<Tone, string> = {
  ink: "bg-ink text-paper",
  scrap: "bg-scrap-soft text-scrap-deep",
  leaf: "bg-leaf-soft text-leaf",
  amber: "bg-amber-soft text-amber",
  tin: "bg-tin/15 text-tin",
  muted: "bg-paper-2 text-ink-soft",
};

export function Pill({ tone = "muted", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONES[tone], className)}>
      {children}
    </span>
  );
}

export function SampleBadge({ sample }: { sample: boolean }) {
  const { t } = useT();
  return sample ? (
    <Pill tone="muted" className="uppercase tracking-wide text-[10px]">{t("sample")}</Pill>
  ) : (
    <Pill tone="leaf" className="uppercase tracking-wide text-[10px]">● {t("live")}</Pill>
  );
}

export function AiBadge({ byModel = true }: { byModel?: boolean }) {
  const { t } = useT();
  return byModel ? (
    <Pill tone="scrap">
      <SparkIcon /> {t("aiEstimate")}
    </Pill>
  ) : (
    <Pill tone="amber">{t("offlineParse")}</Pill>
  );
}

export function SparkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cn("h-3 w-3", className)} aria-hidden="true">
      <path d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16l-1.8-6.2L0 8l6.2-1.8z" fill="currentColor" />
    </svg>
  );
}

export function MaterialDot({ id, className }: { id: MaterialId; className?: string }) {
  return (
    <span
      className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg", className)}
      style={{ background: `${MATERIALS[id].color}26`, boxShadow: `inset 0 0 0 1.5px ${MATERIALS[id].color}55` }}
      aria-hidden="true"
    >
      {MATERIALS[id].emoji}
    </span>
  );
}

export function MaterialName({ id }: { id: MaterialId }) {
  const { lang } = useT();
  return <>{MATERIALS[id][lang]}</>;
}

export function SectionTitle({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <div className="mb-5">
      {kicker && (
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-scrap to-[#f2a33a] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white shadow-sm">
          {kicker}
        </div>
      )}
      <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{title}</h2>
      {sub && <p className="mt-1.5 max-w-2xl text-ink-soft">{sub}</p>}
    </div>
  );
}

/** Page heading with a colourful icon tile. */
export function PageTitle({ icon, gradient, title, sub }: { icon: string; gradient: string; title: string; sub?: string }) {
  return (
    <div className="flex items-start gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <span
        className={cn("grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-2xl text-white shadow-lg ring-4 ring-card", gradient)}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-ink-soft">{sub}</p>}
      </div>
    </div>
  );
}

export function Toaster() {
  const toasts = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
      {toasts.map((x) => (
        <button
          key={x.id}
          onClick={() => dismissToast(x.id)}
          className={cn(
            "pointer-events-auto max-w-md rounded-xl px-4 py-3 text-left text-sm font-medium shadow-xl animate-in fade-in slide-in-from-bottom-3",
            x.tone === "ok" && "bg-ink text-paper",
            x.tone === "warn" && "bg-amber-soft text-ink border border-amber/40",
            x.tone === "info" && "bg-card text-ink border border-line",
          )}
        >
          {x.text}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const { t } = useT();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-6 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        className={cn(
          "max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-paper p-5 shadow-2xl sm:rounded-3xl animate-in slide-in-from-bottom-6",
          wide ? "sm:max-w-2xl" : "sm:max-w-lg",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button onClick={onClose} className="no-print grid h-10 w-10 place-items-center rounded-full hover:bg-paper-2" aria-label={t("close")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
