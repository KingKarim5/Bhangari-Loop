"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import type { ComponentProps, PointerEvent } from "react";
import { cn } from "@/lib/utils";

/** Fades and lifts content into view once, as it scrolls in. */
export function Reveal({ delay = 0, y = 18, className, ...props }: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...props}
    />
  );
}

/** Staggered entrance for lists: wrap items in <StaggerItem>. */
export function Stagger({ className, ...props }: HTMLMotionProps<"ul">) {
  const reduce = useReducedMotion();
  return (
    <motion.ul
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
      className={className}
      {...props}
    />
  );
}

export function StaggerItem({ className, ...props }: HTMLMotionProps<"li">) {
  return (
    <motion.li
      variants={{
        hidden: { opacity: 0, y: 14 },
        show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
      }}
      className={className}
      {...props}
    />
  );
}

/** Card wrapper with a soft glow that follows the pointer. */
export function Spotlight({ className, color, style, ...props }: ComponentProps<"div"> & { color?: string }) {
  function move(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  }
  return (
    <div
      onPointerMove={move}
      className={cn("spotlight", className)}
      style={{ ...(color ? ({ "--spot": color } as React.CSSProperties) : {}), ...style }}
      {...props}
    />
  );
}
