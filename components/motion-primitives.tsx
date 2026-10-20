"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { formatMoney } from "@/lib/money";

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Count-up plumbing. The motion value starts at the FINAL figure, so SSR,
 * no-JS and reduced-motion always show the real number. Only when the
 * element scrolls into view (and motion is allowed) does it replay from 0
 * and settle exactly on the target — never a wrong resting value.
 */
function useCountUp(target: number, format: (value: number) => string) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-24px" });
  const reduce = useReducedMotion();
  const value = useMotionValue(target);
  const text: MotionValue<string> = useTransform(value, (v) => format(v));

  useEffect(() => {
    if (!inView || reduce) return;
    value.set(0);
    const controls = animate(value, target, { duration: 0.9, ease: EASE_OUT });
    return () => controls.stop();
  }, [inView, reduce, target, value]);

  return { ref, text };
}

/** Animated number with a caller-supplied formatter. */
export function AnimatedNumber({
  value,
  format,
  className,
}: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  const { ref, text } = useCountUp(value, format);
  return (
    <motion.span ref={ref} className={className}>
      {text}
    </motion.span>
  );
}

/** Money figure (integer minor units) that counts up when first seen. */
export function AnimatedMoney({
  minor,
  currency,
  className,
}: {
  minor: number;
  currency: string;
  className?: string;
}) {
  return (
    <AnimatedNumber
      value={minor}
      format={(v) => formatMoney(Math.round(v), currency)}
      className={className}
    />
  );
}

/** Plain integer counter that counts up when first seen. */
export function AnimatedCount({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <AnimatedNumber
      value={value}
      format={(v) => Math.round(v).toLocaleString("en-US")}
      className={className}
    />
  );
}

/** Very gentle idle float for decorative tiles/cards. Transform-only. */
export function Float({
  children,
  className,
  amplitude = 5,
  duration = 5.5,
}: {
  children: ReactNode;
  className?: string;
  amplitude?: number;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -amplitude, 0] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}
