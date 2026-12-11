"use client";

import React, { useRef, useEffect, useCallback } from "react";

// ─── Star type ───────────────────────────────────────────────────────────────
interface Star {
  x: number;
  y: number;
  radius: number;
  baseOpacity: number;
  opacity: number;
  twinkleSpeed: number;
  twinklePhase: number;
}

// ─── Drifting particle type ──────────────────────────────────────────────────
interface Particle {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  baseOpacity: number;
  vx: number;
  vy: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
}

// ─── Volumetric light beam type ──────────────────────────────────────────────
interface LightBeam {
  x: number;           // base X position (fraction 0-1 of canvas width)
  width: number;       // width at base (fraction of canvas width)
  topWidth: number;    // width at top (fraction)
  opacity: number;
  swaySpeed: number;
  swayAmplitude: number;
  swayPhase: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────
const STAR_COUNT = 60;
const PARTICLE_COUNT = 18;
const BEAM_COUNT = 2;

const PARTICLE_COLORS = [
  "rgba(59, 130, 246,",   // blue-500
  "rgba(96, 165, 250,",   // blue-400
  "rgba(6, 182, 212,",    // cyan-500
  "rgba(147, 197, 253,",  // blue-300
  "rgba(165, 180, 252,",  // indigo-300
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function createStars(w: number, h: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const baseOpacity = rand(0.15, 0.85);
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      radius: rand(0.5, 1.8),
      baseOpacity,
      opacity: baseOpacity,
      twinkleSpeed: rand(0.3, 1.8),
      twinklePhase: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

function createParticles(w: number, h: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const baseOpacity = rand(0.08, 0.35);
    const angle = Math.random() * Math.PI * 2;
    const speed = rand(0.08, 0.3);
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      radius: rand(1, 2.5),
      baseOpacity,
      opacity: baseOpacity,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      twinkleSpeed: rand(0.4, 1.2),
      twinklePhase: Math.random() * Math.PI * 2,
      color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
    });
  }
  return particles;
}

function createBeams(): LightBeam[] {
  const beams: LightBeam[] = [];
  const positions = [0.2, 0.78];
  for (let i = 0; i < BEAM_COUNT; i++) {
    beams.push({
      x: positions[i],
      width: rand(0.08, 0.18),
      topWidth: rand(0.25, 0.45),
      opacity: rand(0.015, 0.035),
      swaySpeed: rand(0.1, 0.25),
      swayAmplitude: rand(0.01, 0.03),
      swayPhase: Math.random() * Math.PI * 2,
    });
  }
  return beams;
}

export default function ParticleBackground({ theme = "dark" }: { theme?: "light" | "dark" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const starsRef = useRef<Star[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const beamsRef = useRef<LightBeam[]>([]);
  const prefersReducedMotionRef = useRef(false);
  const isIntersectingRef = useRef(true);

  const isDark = theme === "dark";

  // ─── Draw a single frame ────────────────────────────────────────────────
  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
    ctx.clearRect(0, 0, w, h);
    const reducedMotion = prefersReducedMotionRef.current;

    // ── Volumetric light beams ──────────────────────────────────────────
    if (!reducedMotion) {
      for (const beam of beamsRef.current) {
        const sway = Math.sin(time * beam.swaySpeed + beam.swayPhase) * beam.swayAmplitude;
        const baseX = (beam.x + sway) * w;
        const baseHalfW = (beam.width * w) / 2;
        const topHalfW = (beam.topWidth * w) / 2;

        const gradient = ctx.createLinearGradient(baseX, h, baseX, 0);
        const beamOpacityMultiplier = isDark ? 1.0 : 0.4;
        gradient.addColorStop(0, `rgba(59, 130, 246, ${beam.opacity * 1.5 * beamOpacityMultiplier})`);
        gradient.addColorStop(0.3, `rgba(6, 182, 212, ${beam.opacity * beamOpacityMultiplier})`);
        gradient.addColorStop(0.7, `rgba(59, 130, 246, ${beam.opacity * 0.3 * beamOpacityMultiplier})`);
        gradient.addColorStop(1, "rgba(59, 130, 246, 0)");

        ctx.beginPath();
        ctx.moveTo(baseX - baseHalfW, h);
        ctx.lineTo(baseX - topHalfW, 0);
        ctx.lineTo(baseX + topHalfW, 0);
        ctx.lineTo(baseX + baseHalfW, h);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
      }
    }

    // ── Stars ────────────────────────────────────────────────────────────
    for (const star of starsRef.current) {
      if (!reducedMotion) {
        star.opacity =
          star.baseOpacity +
          Math.sin(time * star.twinkleSpeed + star.twinklePhase) *
            (star.baseOpacity * 0.5);
      }

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      
      const starOpacityVal = Math.max(0, Math.min(1, star.opacity));
      if (isDark) {
        ctx.fillStyle = `rgba(255, 255, 255, ${starOpacityVal})`;
      } else {
        ctx.fillStyle = `rgba(59, 130, 246, ${starOpacityVal * 0.25})`;
      }
      ctx.fill();
    }

    // ── Drifting particles ─────────────────────────────────────────────
    if (!reducedMotion) {
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        p.opacity =
          p.baseOpacity +
          Math.sin(time * p.twinkleSpeed + p.twinklePhase) *
            (p.baseOpacity * 0.6);

        const clampedOpacity = Math.max(0, Math.min(1, p.opacity));
        const particleOpacityMultiplier = isDark ? 1.0 : 0.35;

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 3);
        grad.addColorStop(0, `${p.color} ${clampedOpacity * particleOpacityMultiplier})`);
        grad.addColorStop(1, `${p.color} 0)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 3, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }
  }, [isDark]);

  // ─── Init & animation loop ──────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotionRef.current = mql.matches;

    // Device Pixel Ratio capped to 1.5 for ultra fast GPU performance
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      starsRef.current = createStars(window.innerWidth, window.innerHeight);
      particlesRef.current = createParticles(window.innerWidth, window.innerHeight);
      beamsRef.current = createBeams();
    };

    resize();
    window.addEventListener("resize", resize);

    let startTime: number | null = null;
    const loop = (timestamp: number) => {
      if (document.hidden || !isIntersectingRef.current) {
        animFrameRef.current = requestAnimationFrame(loop);
        return;
      }

      if (startTime === null) startTime = timestamp;
      const elapsed = (timestamp - startTime) / 1000;

      draw(ctx, window.innerWidth, window.innerHeight, elapsed);

      if (prefersReducedMotionRef.current) return;

      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);

    // Pause rendering when canvas is not intersecting
    const observer = new IntersectionObserver(
      (entries) => {
        isIntersectingRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none will-change-transform"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        width: "100%",
        height: "100%",
        transform: "translate3d(0,0,0)",
      }}
    />
  );
}
