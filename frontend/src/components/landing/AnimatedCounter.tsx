"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";

// ─── Props ───────────────────────────────────────────────────────────────────
interface AnimatedCounterProps {
  target: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}

// ─── Easing: easeOutExpo ─────────────────────────────────────────────────────
function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function AnimatedCounter({
  target,
  duration = 2000,
  suffix = "",
  prefix = "",
  decimals = 0,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState<string>("0");
  const containerRef = useRef<HTMLSpanElement>(null);
  const hasAnimatedRef = useRef(false);
  const rafRef = useRef<number>(0);

  // ── Format number with fixed decimals ──────────────────────────────────
  const format = useCallback(
    (value: number): string => {
      return value.toFixed(decimals);
    },
    [decimals]
  );

  // ── Animate counting ──────────────────────────────────────────────────
  const startCounting = useCallback(() => {
    if (hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    let startTime: number | null = null;

    const step = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutExpo(progress);
      const currentValue = easedProgress * target;

      setDisplayValue(format(currentValue));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        // Ensure we land exactly on the target
        setDisplayValue(format(target));
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [target, duration, format]);

  // ── Intersection Observer ──────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            startCounting();
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(rafRef.current);
    };
  }, [startCounting]);

  return (
    <span ref={containerRef} className="tabular-nums">
      {prefix}
      {displayValue}
      {suffix}
    </span>
  );
}
