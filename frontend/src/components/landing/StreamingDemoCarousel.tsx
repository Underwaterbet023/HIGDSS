"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, ChevronLeft, ChevronRight, ArrowRight, Sparkles } from "lucide-react";

export interface DemoCardData {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  desc: string;
  youtubeId: string;
  poster: string;
  duration: string;
  quality: string;
  categories: string[];
  chapterIndex: number;
  baseIndex?: number;
}

// 4 Core HIGDSS Demo Cards
const BASE_DEMO_CARDS: DemoCardData[] = [
  {
    id: "demo-1",
    badge: "DEMO 1",
    title: "OPERATIONAL DIGITAL TWIN",
    subtitle: "3D Aquifer Physics Simulation",
    desc: "See how real-time data and AI models come together to power the 3D spatiotemporal digital twin.",
    youtubeId: "zsoCRXbq80w",
    poster: "https://img.youtube.com/vi/zsoCRXbq80w/maxresdefault.jpg",
    duration: "02:43",
    quality: "4K",
    categories: ["Digital Twin", "Satellite", "GIS"],
    chapterIndex: 0,
  },
  {
    id: "demo-2",
    badge: "DEMO 2",
    title: "AI PREDICTION PIPELINE",
    subtitle: "LSTM Spatiotemporal Forecasting",
    desc: "Understand how AI models process hydrological data and generate accurate predictions.",
    youtubeId: "RzlkxgpuNeg",
    poster: "https://img.youtube.com/vi/RzlkxgpuNeg/maxresdefault.jpg",
    duration: "00:10",
    quality: "4K",
    categories: ["AI / Machine Learning", "ML", "Decision Support"],
    chapterIndex: 1,
  },
  {
    id: "demo-3",
    badge: "DEMO 3",
    title: "IOT & TELEMETRY ANALYTICS",
    subtitle: "Live Ground Sensor Relays",
    desc: "Explore live sensor networks and telemetry analytics in action.",
    youtubeId: "U16ig5ExxHk",
    poster: "https://img.youtube.com/vi/U16ig5ExxHk/maxresdefault.jpg",
    duration: "03:48",
    quality: "4K",
    categories: ["IoT / Sensors", "Telemetry", "GIS"],
    chapterIndex: 2,
  },
  {
    id: "demo-4",
    badge: "DEMO 4",
    title: "DROUGHT SUPPORT SYSTEM",
    subtitle: "MAR & Vulnerability Intelligence",
    desc: "See how HIGDSS helps predict, monitor, and mitigate drought risks.",
    youtubeId: "rfpfSEB7ci0",
    poster: "https://img.youtube.com/vi/rfpfSEB7ci0/maxresdefault.jpg",
    duration: "04:46",
    quality: "4K",
    categories: ["Drought Intelligence", "MAR", "AI"],
    chapterIndex: 3,
  },
];

// Duplicate 3x to form a 12-item 360° 3D Cylindrical Ring Series (30° per card)
const RING_CARDS: (DemoCardData & { uniqueKey: string; baseIndex: number })[] = [
  ...BASE_DEMO_CARDS.map((c, i) => ({ ...c, uniqueKey: `set1-${c.id}-${i}`, baseIndex: i })),
  ...BASE_DEMO_CARDS.map((c, i) => ({ ...c, uniqueKey: `set2-${c.id}-${i}`, baseIndex: i })),
  ...BASE_DEMO_CARDS.map((c, i) => ({ ...c, uniqueKey: `set3-${c.id}-${i}`, baseIndex: i })),
];

interface StreamingDemoCarouselProps {
  onOpenVideoModal: (chapterIndex: number) => void;
  onExploreAll?: () => void;
}

export default function StreamingDemoCarousel({ onOpenVideoModal, onExploreAll }: StreamingDemoCarouselProps) {
  const [rotationY, setRotationY] = useState(0);
  const [activeBaseIndex, setActiveBaseIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hoveredCardKey, setHoveredCardKey] = useState<string | null>(null);

  const rotationYRef = useRef(0);
  const speedRef = useRef(0.32);           // Continuous 3D Ring rotation velocity (deg per frame)
  const targetSpeedRef = useRef(0.32);     // Target velocity for smooth 300ms deceleration
  const animFrameRef = useRef<number>(0);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartRotationRef = useRef(0);
  const dragVelocityRef = useRef(0);
  const lastMouseXRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // 3D Ring Parameters
  const TOTAL_ITEMS = RING_CARDS.length;
  const ANGLE_STEP = 360 / TOTAL_ITEMS;    // 30° per card

  // Continuous 60 FPS 3D Ring Animation Loop
  useEffect(() => {
    let lastTime = performance.now();

    const updateRing = (now: number) => {
      const delta = Math.min((now - lastTime) / 16.666, 2);
      lastTime = now;

      if (!isDraggingRef.current) {
        // Smoothly interpolate current speed towards target speed over 300ms
        speedRef.current += (targetSpeedRef.current - speedRef.current) * 0.1;

        // Add drag inertia momentum decay if released
        if (Math.abs(dragVelocityRef.current) > 0.01) {
          rotationYRef.current += dragVelocityRef.current;
          dragVelocityRef.current *= 0.92;
        } else {
          rotationYRef.current += speedRef.current * delta;
        }

        setRotationY(rotationYRef.current);
      }

      // Determine front active base index
      const normalizedAngle = ((-rotationYRef.current % 360) + 360) % 360;
      const frontCardIndex = Math.round(normalizedAngle / ANGLE_STEP) % TOTAL_ITEMS;
      const card = RING_CARDS[(frontCardIndex + TOTAL_ITEMS) % TOTAL_ITEMS];
      if (card) {
        setActiveBaseIndex(card.baseIndex);
      }

      animFrameRef.current = requestAnimationFrame(updateRing);
    };

    animFrameRef.current = requestAnimationFrame(updateRing);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [TOTAL_ITEMS, ANGLE_STEP]);

  // Handle section hover pause (smooth deceleration over 300ms)
  const handleMouseEnter = () => {
    setIsHovered(true);
    targetSpeedRef.current = 0;
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setHoveredCardKey(null);
    targetSpeedRef.current = 0.32;
  };

  // Drag & Touch Swipe support directly rotating the 3D ring
  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    isDraggingRef.current = true;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    dragStartXRef.current = clientX;
    lastMouseXRef.current = clientX;
    dragStartRotationRef.current = rotationYRef.current;
    dragVelocityRef.current = 0;
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDraggingRef.current) return;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const deltaX = clientX - dragStartXRef.current;
    const mouseDeltaX = clientX - lastMouseXRef.current;
    lastMouseXRef.current = clientX;

    // Convert pixels to rotation degrees
    rotationYRef.current = dragStartRotationRef.current + deltaX * 0.22;
    dragVelocityRef.current = mouseDeltaX * 0.22;
    setRotationY(rotationYRef.current);
  };

  const handleMouseUp = () => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
    }
  };

  // Rotate ring by steps (30°)
  const rotateStep = (steps: number) => {
    targetSpeedRef.current = 0;
    const targetAngle = rotationYRef.current + steps * ANGLE_STEP;
    let startAngle = rotationYRef.current;
    let startTime: number | null = null;
    const duration = 500; // ms

    const animateStep = (time: number) => {
      if (!startTime) startTime = time;
      const progress = Math.min((time - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      rotationYRef.current = startAngle + (targetAngle - startAngle) * ease;
      setRotationY(rotationYRef.current);

      if (progress < 1) {
        requestAnimationFrame(animateStep);
      } else {
        setTimeout(() => {
          if (!isHovered) targetSpeedRef.current = 0.32;
        }, 1500);
      }
    };

    requestAnimationFrame(animateStep);
  };

  // Scroll directly to a base index (0, 1, 2, 3)
  const scrollIndex = (targetBaseIndex: number) => {
    targetSpeedRef.current = 0;
    const diff = (targetBaseIndex - activeBaseIndex + 4) % 4;
    const stepDiff = diff > 2 ? diff - 4 : diff;
    rotateStep(-stepDiff);
  };

  // Handle Card Click: rotates card to front and opens video modal
  const handleCardClick = (card: DemoCardData, ringIdx: number) => {
    targetSpeedRef.current = 0;
    // Calculate rotation to bring clicked card to 0° (front center)
    const cardAngle = ringIdx * ANGLE_STEP;
    const targetRot = -cardAngle;
    rotationYRef.current = targetRot;
    setRotationY(targetRot);
    if (card.baseIndex !== undefined) setActiveBaseIndex(card.baseIndex);

    // Open video player modal
    onOpenVideoModal(card.chapterIndex);
  };

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") return;
      if (e.key === "ArrowLeft") {
        rotateStep(1);
      } else if (e.key === "ArrowRight") {
        rotateStep(-1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeBaseIndex]);

  // Calculate 3D Transform attributes for each card on the ring
  const getCard3DStyle = (idx: number) => {
    const cardAngle = idx * ANGLE_STEP;
    // Relative angle between card and current ring rotation
    let relAngle = (cardAngle + rotationY) % 360;
    if (relAngle > 180) relAngle -= 360;
    if (relAngle < -180) relAngle += 360;

    const absAngle = Math.abs(relAngle);
    const rad = relAngle * (Math.PI / 180);

    // 3D Ring Radius (Dynamic for screen size)
    const radiusZ = typeof window !== "undefined" && window.innerWidth < 640 ? 420 : 760;

    // 3D Trigonometric Coordinates
    const x = radiusZ * Math.sin(rad);
    const z = radiusZ * (Math.cos(rad) - 1); // Front card at relAngle 0 is z=0
    const rotateYCard = -relAngle * 0.65;     // Facing arc angle

    // Cinematic Depth Physics based on distance from front (0°)
    let scale = 0.78;
    let opacity = 0.40;
    let blur = "blur(2.5px)";
    let zIndex = 10;
    let isActive = false;

    if (absAngle < 15) {
      // Front active center card
      scale = 1.08;
      opacity = 1.0;
      blur = "none";
      zIndex = 40;
      isActive = true;
    } else if (absAngle < 45) {
      // Immediate neighbor cards along the 3D arc
      scale = 0.90;
      opacity = 0.75;
      blur = "none";
      zIndex = 25;
    } else if (absAngle < 90) {
      // Outer curved cards
      scale = 0.82;
      opacity = 0.50;
      blur = "blur(1.5px)";
      zIndex = 15;
    }

    return {
      x,
      z,
      rotateYCard,
      scale,
      opacity,
      blur,
      zIndex,
      isActive,
      absAngle,
    };
  };

  return (
    <section
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative w-full py-20 lg:py-28 bg-[#020817] text-white overflow-hidden select-none will-change-transform"
    >
      {/* 🌌 SpaceX & Mission Control Ambient 3D Space Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#020817] via-[#06162E] to-[#020817] pointer-events-none -z-10" />

      {/* Soft Aurora Lighting & Light Rays */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1300px] h-[700px] bg-blue-600/12 rounded-full blur-[150px] pointer-events-none -z-10 animate-pulse" />

      {/* Animated 3D Orbit Lines SVG */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20 select-none -z-10" viewBox="0 0 1440 600">
        <ellipse cx="720" cy="300" rx="720" ry="260" stroke="rgba(0,140,255,0.3)" strokeWidth="1.5" strokeDasharray="6 12" fill="none" className="animate-[spin_90s_linear_infinite]" />
        <ellipse cx="720" cy="300" rx="920" ry="340" stroke="rgba(0,255,200,0.18)" strokeWidth="1" strokeDasharray="4 8" fill="none" className="animate-[spin_130s_linear_infinite_reverse]" />
      </svg>

      {/* Twinkling Starfield Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.18)_1px,transparent_1px)] bg-[size:36px_36px] opacity-30 pointer-events-none -z-10" />

      {/* Space Mesh Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,120,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,120,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px] pointer-events-none opacity-40 -z-10" />

      {/* ──────── HEADER ──────── */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 text-center mb-10 sm:mb-14 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="space-y-4"
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.3em] text-blue-400 shadow-[0_0_20px_rgba(0,120,255,0.25)]">
            <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            PRODUCT EXPERIENCE
          </span>

          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black font-outfit text-white tracking-tight leading-tight">
            Watch the HIGDSS Platform in Action
          </h2>

          <p className="text-xs sm:text-sm md:text-base max-w-3xl mx-auto text-slate-400 font-medium leading-relaxed">
            Discover how Satellite Intelligence, Artificial Intelligence, IoT Telemetry, Digital Twin, GIS Analytics and Decision Support work together.
          </p>
        </motion.div>
      </div>

      {/* ──────── 3D CYLINDRICAL RING CAROUSEL SHOWCASE ──────── */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
        className="relative w-full h-[580px] flex items-center justify-center cursor-grab active:cursor-grabbing overflow-visible z-10"
        style={{
          perspective: "1400px",
          perspectiveOrigin: "50% 50%",
        }}
      >
        {/* Left Floating Circular Glass Arrow */}
        <button
          onClick={() => rotateStep(1)}
          aria-label="Rotate Ring Left"
          className="absolute left-3 sm:left-8 lg:left-12 top-1/2 -translate-y-1/2 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#081226]/85 backdrop-blur-xl border border-white/20 shadow-[0_10px_30px_rgba(0,0,0,0.6),0_0_25px_rgba(0,120,255,0.3)] flex items-center justify-center text-white hover:text-blue-400 hover:scale-110 hover:border-blue-500/80 hover:shadow-[0_0_35px_rgba(0,140,255,0.6)] transition-all duration-300 group"
        >
          <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7 group-hover:-translate-x-0.5 transition-transform" />
        </button>

        {/* Right Floating Circular Glass Arrow */}
        <button
          onClick={() => rotateStep(-1)}
          aria-label="Rotate Ring Right"
          className="absolute right-3 sm:right-8 lg:right-12 top-1/2 -translate-y-1/2 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#081226]/85 backdrop-blur-xl border border-white/20 shadow-[0_10px_30px_rgba(0,0,0,0.6),0_0_25px_rgba(0,120,255,0.3)] flex items-center justify-center text-white hover:text-blue-400 hover:scale-110 hover:border-blue-500/80 hover:shadow-[0_0_35px_rgba(0,140,255,0.6)] transition-all duration-300 group"
        >
          <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7 group-hover:translate-x-0.5 transition-transform" />
        </button>

        {/* 3D Ring Series Stage (Preserves 3D transform hierarchy) */}
        <div
          className="relative w-full max-w-[1400px] h-full flex items-center justify-center"
          style={{
            transformStyle: "preserve-3d",
          }}
        >
          {RING_CARDS.map((card, ringIdx) => {
            const { x, z, rotateYCard, scale, opacity, blur, zIndex, isActive, absAngle } = getCard3DStyle(ringIdx);
            const isCardHovered = hoveredCardKey === card.uniqueKey;

            // Hide cards wrapped behind the back of the 3D ring (|absAngle| > 100°)
            if (absAngle > 100) return null;

            return (
              <div
                key={card.uniqueKey}
                className="absolute top-1/2 left-1/2 w-[340px] sm:w-[420px] h-[520px] -ml-[170px] sm:-ml-[210px] -mt-[260px] transition-all duration-500 ease-out shrink-0"
                style={{
                  zIndex,
                  transform: `translate3d(${x}px, 0px, ${z}px) rotateY(${rotateYCard}deg) scale(${isCardHovered ? 1.08 : scale})`,
                  transformStyle: "preserve-3d",
                  filter: blur,
                  opacity,
                  willChange: "transform, opacity",
                }}
                onMouseEnter={() => setHoveredCardKey(card.uniqueKey)}
                onMouseLeave={() => setHoveredCardKey(null)}
                onClick={() => handleCardClick(card, ringIdx)}
              >
                <div
                  className={`group relative rounded-[24px] overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-500 w-full h-full ${
                    isActive
                      ? "border-[2px] border-blue-500 shadow-[0_25px_80px_rgba(0,120,255,0.5)] bg-[#081226]/90 backdrop-blur-[20px]"
                      : "border border-white/10 shadow-[0_20px_60px_rgba(0,120,255,0.15)] bg-[#081226]/80 backdrop-blur-[20px] hover:border-blue-500/50 hover:shadow-[0_20px_60px_rgba(0,140,255,0.3)]"
                  }`}
                >
                  {/* Glowing Blue Neon Outline Shimmer on Front Active Card */}
                  {isActive && (
                    <div className="absolute inset-0 rounded-[24px] ring-2 ring-blue-500/80 pointer-events-none z-30 animate-pulse shadow-[inset_0_0_25px_rgba(0,140,255,0.35)]" />
                  )}

                  {/* Soft Blue Radial Background Glow */}
                  <div className="absolute -inset-10 bg-blue-500/15 rounded-full blur-[100px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none z-0" />

                  {/* 🎬 THUMBNAIL AREA (Top 65% Height ~ 338px) */}
                  <div className="relative w-full h-[65%] overflow-hidden rounded-t-[24px] bg-slate-950 z-10 shrink-0 select-none">
                    {/* Video Snapshot Preview */}
                    <img
                      src={card.poster}
                      alt={card.title}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out brightness-90 group-hover:brightness-105"
                      style={{
                        transform: isCardHovered ? "scale(1.08)" : "scale(1.0)",
                      }}
                    />

                    {/* Dark Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081226] via-slate-950/20 to-transparent z-10" />

                    {/* 110px EXPANDING GLASS PLAY BUTTON WITH RIPPLE */}
                    <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                      <motion.div
                        animate={{
                          scale: isCardHovered ? 1.22 : 1.0,
                        }}
                        transition={{ type: "spring", stiffness: 220, damping: 20 }}
                        className="relative w-[90px] h-[90px] group-hover:w-[110px] group-hover:h-[110px] rounded-full bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-[0_0_35px_rgba(0,120,255,0.6)] group-hover:shadow-[0_0_60px_rgba(0,140,255,0.95)] group-hover:border-blue-400/80 transition-all duration-500 pointer-events-auto"
                      >
                        <div className="absolute -inset-2 rounded-full border border-blue-400/30 opacity-0 group-hover:opacity-100 group-hover:animate-ping pointer-events-none" />
                        <Play className="w-10 h-10 text-white fill-white ml-1.5 group-hover:scale-115 transition-transform duration-300" />
                      </motion.div>
                    </div>

                    {/* Badges on Thumbnail Overlay */}
                    <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
                      <span className="bg-blue-600/90 backdrop-blur-md border border-blue-400/40 px-3 py-1 rounded-full text-[10px] font-black text-white uppercase tracking-widest shadow-md">
                        {card.badge}
                      </span>
                    </div>

                    <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                      <span className="bg-slate-950/80 backdrop-blur-md border border-white/15 px-2.5 py-0.5 rounded text-[9px] font-mono font-bold text-slate-300 uppercase tracking-widest">
                        {card.duration}
                      </span>
                      <span className="bg-blue-500/20 backdrop-blur-md border border-blue-400/30 px-2.5 py-0.5 rounded text-[9px] font-black text-blue-400 uppercase tracking-wider">
                        {card.quality}
                      </span>
                    </div>
                  </div>

                  {/* 📝 METADATA DETAILS (Bottom 35% Height ~ 182px) */}
                  <div className="p-6 flex flex-col justify-between flex-1 border-t border-white/10 bg-[#081226]/90 backdrop-blur-md z-20">
                    <div className="space-y-2 text-left">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base sm:text-lg font-black font-outfit text-white group-hover:text-blue-400 transition-colors uppercase tracking-wide">
                          {card.title}
                        </h3>
                      </div>

                      <p className="text-[11.5px] leading-relaxed text-slate-300 font-normal line-clamp-2">
                        {card.desc}
                      </p>
                    </div>

                    {/* Category Chips */}
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/5">
                      {card.categories.map((cat) => (
                        <span
                          key={cat}
                          className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-[9px] font-bold text-slate-400 uppercase tracking-wider group-hover:border-blue-500/30 group-hover:text-blue-300 transition-colors"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ──────── BOTTOM ANIMATED DOT INDICATORS (4 PRIMARY DOTS) ──────── */}
      <div className="flex items-center justify-center gap-2.5 mt-6 relative z-10">
        {BASE_DEMO_CARDS.map((_, idx) => (
          <button
            key={idx}
            onClick={() => scrollIndex(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={`h-2.5 rounded-full transition-all duration-500 ${
              activeBaseIndex === idx
                ? "w-9 bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.9)]"
                : "w-2.5 bg-white/20 hover:bg-white/40"
            }`}
          />
        ))}
      </div>

      {/* ──────── CTA BUTTONS ──────── */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-12 relative z-10 px-6"
      >
        {/* Primary CTA */}
        <button
          onClick={onExploreAll}
          className="group relative px-8 py-4 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-[0_10px_30px_rgba(0,120,255,0.35)] hover:shadow-[0_15px_40px_rgba(0,120,255,0.55)] hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-3 overflow-hidden"
        >
          <span className="relative z-10 flex items-center gap-2">
            <Play className="w-4 h-4 fill-white" />
            Explore All Demonstrations
          </span>
          <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/25 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
        </button>

        {/* Secondary CTA */}
        <button
          onClick={onExploreAll}
          className="px-8 py-4 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-slate-300 hover:text-white bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-blue-600/10 backdrop-blur-md hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2 group"
        >
          View Complete Playlist
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </motion.div>
    </section>
  );
}
