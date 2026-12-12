"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { Btn, Modal, Toaster } from "@/components/kit";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { useT, type TKey } from "@/lib/i18n";
import { actions, useAppState } from "@/lib/store";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

const NAV: { href: string; key: TKey; icon: ReactNode }[] = [
  { href: "/household", key: "navSell", icon: <IconHome /> },
  { href: "/collector", key: "navCollect", icon: <IconCart /> },
  { href: "/rates", key: "navRates", icon: <IconTag /> },
  { href: "/insights", key: "navInsights", icon: <IconChart /> },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang } = useT();
  const { role } = useAppState();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    document.documentElement.lang = lang === "bn" ? "bn" : "en";
  }, [lang]);

  function switchRole(next: Role) {
    actions.setRole(next);
    router.push(next === "household" ? "/household" : "/collector");
  }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-md">
        <div className="h-[3px] w-full bg-[linear-gradient(90deg,var(--scrap),#f2a33a,var(--leaf),var(--tin),var(--scrap))] bg-[length:200%_100%] animate-[slide-bg_12s_linear_infinite]" aria-hidden="true" />
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg" aria-label={t("brand")}>
            <LogoMark size={34} />
            <span className="font-display text-lg font-extrabold tracking-tight">{t("brand")}</span>
          </Link>

          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => {
              const active = pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative isolate rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                    active ? "text-paper" : "text-ink-soft hover:bg-paper-2 hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 -z-10 rounded-lg bg-ink"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  {t(n.key)}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center rounded-xl border border-line bg-card p-1 sm:flex" role="group" aria-label={t("viewingAs")}>
              {(["household", "collector"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => switchRole(r)}
                  aria-pressed={role === r}
                  className={cn(
                    "relative rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
                    role === r ? "text-white" : "text-ink-soft hover:text-ink",
                  )}
                >
                  {role === r && (
                    <motion.span
                      layoutId="role-pill"
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-scrap to-[#f08a3c]"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{t(r)}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => actions.setLang(lang === "en" ? "bn" : "en")}
              className="flex h-10 items-center gap-1 rounded-xl border-2 border-ink bg-card px-3 text-sm font-bold"
              aria-label={lang === "en" ? "বাংলায় দেখুন" : "Switch to English"}
            >
              <span className={cn(lang === "en" ? "text-ink" : "text-ink-soft/60")}>EN</span>
              <span className="text-ink-soft/50">/</span>
              <span className={cn(lang === "bn" ? "text-ink" : "text-ink-soft/60")}>বাং</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" className="flex-1 pb-24 md:pb-10">
        {children}
      </main>

      <Footer />

      {/* Mobile bottom navigation: big targets, icons + labels */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur md:hidden" aria-label="Main">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {NAV.map((n) => {
            const active = pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", active ? "text-scrap" : "text-ink-soft")}
                aria-current={active ? "page" : undefined}
              >
                <span className="relative grid h-7 w-12 place-items-center">
                  {active && (
                    <motion.span
                      layoutId="mobile-nav-pill"
                      className="absolute inset-0 rounded-full bg-scrap-soft"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{n.icon}</span>
                </span>
                {t(n.key)}
              </Link>
            );
          })}
        </div>
      </nav>

      <Toaster />
    </>
  );
}

function Footer() {
  const { t } = useT();
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <footer className="mt-10 border-t border-line bg-paper-2/60 pb-24 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark size={30} />
            <span className="font-display text-lg font-extrabold">{t("brand")}</span>
          </div>
          <p className="mt-3 max-w-md text-sm text-ink-soft">{t("tagline")}</p>
          <p className="mt-4 max-w-md text-xs text-ink-soft">{t("footerTheme")}</p>
          <p className="mt-2 max-w-md text-xs text-ink-soft">{t("footerAi")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
            <span>{t("prototypeNote")}</span>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="rounded-lg border border-line bg-card px-2.5 py-1 font-semibold text-ink hover:bg-paper"
            >
              ↺ {t("resetDemo")}
            </button>
            <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title={t("resetTitle")}>
              <ul className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span aria-hidden="true">🔒</span>
                  <span>{t("resetOnlyHere")}</span>
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true">↺</span>
                  <span>{t("resetWhat")}</span>
                </li>
              </ul>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Btn variant="outline" onClick={() => setConfirmReset(false)}>
                  {t("resetKeep")}
                </Btn>
                <Btn
                  variant="accent"
                  onClick={() => {
                    actions.resetDemo();
                    setConfirmReset(false);
                    toast(t("resetDone"));
                  }}
                >
                  {t("resetGo")}
                </Btn>
              </div>
            </Modal>
          </div>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <div className="overflow-hidden rounded-xl bg-[#0b0d12]">
            <Image src="/diatomic.png" alt="Team Diatomic — Two atoms, one bond" width={320} height={112} className="h-auto w-64" />
          </div>
          <p className="text-sm text-ink-soft md:text-right">{t("footerTeam")}</p>
          <address className="text-sm not-italic font-semibold text-ink md:text-right">Kha, Merul Badda, Dhaka</address>
        </div>
      </div>
    </footer>
  );
}

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}
function IconCart() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 17h2l2-9h11l-2 9H7" />
      <circle cx="8" cy="20" r="1.6" />
      <circle cx="16" cy="20" r="1.6" />
      <path d="M10 8V5h5v3" />
    </svg>
  );
}
function IconTag() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" />
      <circle cx="8" cy="8" r="1.5" />
    </svg>
  );
}
function IconChart() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  );
}
