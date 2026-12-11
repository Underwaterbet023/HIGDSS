"use client";

import React, { useState, useEffect } from "react";
import { 
  Satellite, 
  Globe, 
  Cpu, 
  Radio, 
  Brain, 
  Box, 
  Shield, 
  Leaf,
  Loader2
} from "lucide-react";

interface SplashScreenProps {
  onComplete: () => void;
  theme?: "light" | "dark";
}

export default function SplashScreen({ onComplete, theme = "dark" }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Initializing HIGDSS platform...");
  const [activeCard, setActiveCard] = useState(-1);

  const loadingSteps = [
    { text: "Initializing core systems...", target: 10, card: 0 },
    { text: "Connecting to NASA POWER API...", target: 22, card: 1 },
    { text: "Fetching ISRO satellite telemetry...", target: 35, card: 2 },
    { text: "Loading Google Earth Engine datasets...", target: 48, card: 3 },
    { text: "Calibrating IoT sensor telemetry...", target: 60, card: 4 },
    { text: "Initializing AI & ML prediction models...", target: 73, card: 5 },
    { text: "Loading Digital Twin 3D simulation...", target: 85, card: 6 },
    { text: "Synchronizing decision support matrices...", target: 95, card: 7 },
    { text: "System fully synchronized. Launching...", target: 100, card: 7 },
  ];

  useEffect(() => {
    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < loadingSteps.length) {
        setStatusText(loadingSteps[currentStep].text);
        setProgress(loadingSteps[currentStep].target);
        setActiveCard(loadingSteps[currentStep].card);
        currentStep++;
      } else {
        clearInterval(interval);
        setTimeout(() => onComplete(), 800);
      }
    }, 450);
    return () => clearInterval(interval);
  }, []);

  const leftCards = [
    {
      title: "NASA",
      desc: "Climate & Satellite Data",
      icon: Satellite,
      color: "from-blue-500/20 to-indigo-500/5",
      glowColor: "rgba(59, 130, 246, 0.4)",
      borderColor: "border-blue-500/30",
      lightBorderClass: "border-l-4 border-l-[#2563EB]",
      lightIconColor: "text-[#2563EB]",
      iconColor: "text-blue-400",
      index: 0,
    },
    {
      title: "ISRO",
      desc: "Satellite & Geospatial Intelligence",
      icon: Globe,
      color: "from-orange-500/20 to-amber-500/5",
      glowColor: "rgba(249, 115, 22, 0.4)",
      borderColor: "border-orange-500/30",
      lightBorderClass: "border-l-4 border-l-[#EA580C]",
      lightIconColor: "text-[#EA580C]",
      iconColor: "text-orange-400",
      index: 1,
    },
    {
      title: "GOOGLE EARTH ENGINE",
      desc: "Advanced Geospatial Analytics",
      icon: Cpu,
      color: "from-emerald-500/20 to-teal-500/5",
      glowColor: "rgba(16, 185, 129, 0.4)",
      borderColor: "border-emerald-500/30",
      lightBorderClass: "border-l-4 border-l-[#10B981]",
      lightIconColor: "text-[#10B981]",
      iconColor: "text-emerald-400",
      index: 2,
    },
    {
      title: "IOT SENSORS",
      desc: "Real-time Groundwater Monitoring",
      icon: Radio,
      color: "from-cyan-500/20 to-blue-500/5",
      glowColor: "rgba(6, 182, 212, 0.4)",
      borderColor: "border-cyan-500/30",
      lightBorderClass: "border-l-4 border-l-[#06B6D4]",
      lightIconColor: "text-[#06B6D4]",
      iconColor: "text-cyan-400",
      index: 3,
    },
  ];

  const rightCards = [
    {
      title: "AI & ML MODELS",
      desc: "Predictive Analytics & Intelligence",
      icon: Brain,
      color: "from-purple-500/20 to-pink-500/5",
      glowColor: "rgba(168, 85, 247, 0.4)",
      borderColor: "border-purple-500/30",
      lightBorderClass: "border-l-4 border-l-[#8B5CF6]",
      lightIconColor: "text-[#8B5CF6]",
      iconColor: "text-purple-400",
      index: 4,
    },
    {
      title: "DIGITAL TWIN",
      desc: "Virtual Simulation & Scenario Modeling",
      icon: Box,
      color: "from-blue-600/20 to-cyan-500/5",
      glowColor: "rgba(37, 99, 235, 0.4)",
      borderColor: "border-blue-600/30",
      lightBorderClass: "border-l-4 border-l-[#2563EB]",
      lightIconColor: "text-[#2563EB]",
      iconColor: "text-blue-400",
      index: 5,
    },
    {
      title: "DECISION SUPPORT",
      desc: "Smart Recommendations & Policy Guidance",
      icon: Shield,
      color: "from-teal-500/20 to-emerald-500/5",
      glowColor: "rgba(20, 184, 166, 0.4)",
      borderColor: "border-teal-500/30",
      lightBorderClass: "border-l-4 border-l-[#14B8A6]",
      lightIconColor: "text-[#14B8A6]",
      iconColor: "text-teal-400",
      index: 6,
    },
    {
      title: "SUSTAINABLE MANAGEMENT",
      desc: "Water Security for Future Generations",
      icon: Leaf,
      color: "from-green-500/20 to-emerald-500/5",
      glowColor: "rgba(34, 197, 94, 0.4)",
      borderColor: "border-green-500/30",
      lightBorderClass: "border-l-4 border-l-[#22C55E]",
      lightIconColor: "text-[#22C55E]",
      iconColor: "text-green-400",
      index: 7,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-between py-12 px-6 overflow-hidden"
      style={{
        background: theme === "light"
          ? "linear-gradient(135deg, #F0F5FC 0%, #F8FAFC 55%, #E5F0FC 100%)"
          : "radial-gradient(ellipse at 50% 30%, #03142c 0%, #010a17 50%, #000205 100%)",
      }}
    >
      {/* Animated wireframe grid / terrain backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
        {/* Horizontal grid lines with 3D perspective */}
        <div 
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[200vw] h-[60vh] origin-bottom"
          style={{
            transform: "perspective(500px) rotateX(75deg)",
            backgroundImage: theme === "light"
              ? `
                linear-gradient(to bottom, rgba(37, 99, 235, 0.08) 1px, transparent 1px),
                linear-gradient(to right, rgba(37, 99, 235, 0.08) 1px, transparent 1px)
              `
              : `
                linear-gradient(to bottom, rgba(59, 130, 246, 0.1) 1px, transparent 1px),
                linear-gradient(to right, rgba(59, 130, 246, 0.1) 1px, transparent 1px)
              `,
            backgroundSize: "40px 40px",
          }}
        />
        {/* Soft GIS contour / wave lines for Light Mode */}
        {theme === "light" && (
          <div className="absolute inset-0 opacity-40">
            <div className="absolute top-[10%] left-[10%] w-[600px] h-[600px] rounded-full border border-blue-500/5" />
            <div className="absolute top-[5%] left-[5%] w-[800px] h-[800px] rounded-full border border-blue-500/5" />
            <div className="absolute bottom-[10%] right-[10%] w-[500px] h-[500px] rounded-full border border-cyan-500/5" />
          </div>
        )}
        {/* Pulsing light rings from center bottom */}
        <div className="absolute bottom-[-20%] left-1/2 -translate-x-1/2 w-[100vw] h-[100vw] rounded-full border border-blue-500/10 animate-ping opacity-20" style={{ animationDuration: "8s" }} />
        <div className="absolute bottom-[-10%] left-1/2 -translate-x-1/2 w-[80vw] h-[80vw] rounded-full border border-cyan-500/15 animate-ping opacity-10" style={{ animationDuration: "6s" }} />
      </div>

      {/* Subtle AI network nodes background for Light Mode */}
      {theme === "light" && (
        <div 
          className="absolute inset-0 overflow-hidden pointer-events-none opacity-20"
          style={{
            backgroundImage: "radial-gradient(rgba(37, 99, 235, 0.12) 1.5px, transparent 1.5px)",
            backgroundSize: "32px 32px"
          }}
        />
      )}

      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 25 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${1.5 + Math.random() * 2.5}px`,
              height: `${1.5 + Math.random() * 2.5}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              background: theme === "light"
                ? (i % 2 === 0 ? "#2563eb" : "#16a34a")
                : (i % 2 === 0 ? "#60a5fa" : "#22c55e"),
              opacity: theme === "light" ? 0.35 + Math.random() * 0.35 : 0.15 + Math.random() * 0.35,
              animation: `splashParticle ${4 + Math.random() * 5}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 4}s`,
            }}
          />
        ))}
      </div>

      {/* Header Info */}
      <div className="flex flex-col items-center z-10 text-center select-none">
        {/* Top Circular Logo */}
        <div className="relative w-32 h-32 mb-2 flex items-center justify-center">
          {/* Futuristic neon glow backdrops */}
          <div className={`absolute inset-0 rounded-full blur-xl animate-pulse ${
            theme === "light" 
              ? "bg-cyan-300/40 shadow-[0_0_35px_rgba(6,182,212,0.4)]" 
              : "bg-cyan-500/20"
          }`} />
          <div className="absolute inset-2 bg-blue-500/10 rounded-full blur-lg" />
          
          {/* Circular clipped container */}
          <div className="w-28 h-28 rounded-full overflow-hidden border border-cyan-500/35 relative z-10 shadow-[0_0_25px_rgba(6,182,212,0.4)]">
            <img 
              src="/logo.png" 
              alt="HIGDSS Circular Logo" 
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        
        <h1 
          className={`text-5xl md:text-6xl font-black tracking-[0.2em] ${theme === "light" ? "text-[#0F172A]" : "text-white"}`}
          style={{ fontFamily: "var(--font-outfit), 'Outfit', sans-serif" }}
        >
          HIGDSS
        </h1>
        <h2 className={`text-xs md:text-sm font-semibold tracking-[0.3em] uppercase mt-3 max-w-2xl px-4 ${theme === "light" ? "text-blue-600 font-bold" : "text-blue-400"}`}>
          Hydrological Intelligence & Groundwater Decision Support System
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-4 text-[10px] text-slate-500 font-bold tracking-widest uppercase">
          <span>AI-DRIVEN</span>
          <span className="text-blue-500/40">•</span>
          <span>MULTI-SOURCE DATA</span>
          <span className="text-blue-500/40">•</span>
          <span>REAL-TIME INTELLIGENCE</span>
          <span className="text-blue-500/40">•</span>
          <span>SUSTAINABLE FUTURE</span>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center px-4 my-auto z-10">
        
        {/* Left Side Features */}
        <div className="hidden lg:flex lg:col-span-3 flex-col gap-4">
          {leftCards.map((card) => {
            const Icon = card.icon;
            const isActive = activeCard >= card.index;
            return (
              <div
                key={card.title}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-700 backdrop-blur-md ${
                  theme === "light"
                    ? isActive
                      ? `bg-[#ffffff] ${card.lightBorderClass} border-y-[#E5E7EB] border-r-[#E5E7EB] translate-x-2 shadow-[0_8px_20px_rgba(15,23,42,0.08)] scale-105`
                      : "bg-[#ffffff]/60 border-[#E5E7EB] shadow-[0_4px_12px_rgba(15,23,42,0.03)] opacity-60 hover:opacity-90"
                    : isActive 
                      ? `bg-gradient-to-r ${card.color} ${card.borderColor} translate-x-2 shadow-[0_0_20px_${card.glowColor}]` 
                      : "bg-white/[0.01] border-white/5 opacity-30"
                }`}
              >
                <div className={`p-2.5 rounded-lg border transition-all duration-300 ${
                  theme === "light"
                    ? "bg-slate-50 border-[#E5E7EB]"
                    : "bg-white/5 border border-white/10"
                } ${theme === "light" ? card.lightIconColor : card.iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <h4 className={`text-xs font-bold tracking-wider uppercase ${theme === "light" ? "text-slate-900" : "text-white"}`}>{card.title}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-semibold leading-tight">{card.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Water Droplet Visualization */}
        <div className="col-span-1 lg:col-span-6 flex flex-col items-center justify-center relative py-6">
          {/* Circular ripple rings with pulsation in light mode */}
          <div className={`absolute w-96 h-96 rounded-full border border-blue-500/5 ${theme === "light" ? "animate-pulse" : ""}`} />
          <div className="absolute w-80 h-80 rounded-full border border-blue-500/5 animate-pulse" />
          <div className="absolute w-64 h-64 rounded-full border border-blue-400/10" />
          <div className="absolute w-48 h-48 rounded-full border border-blue-300/15" />
          
          {/* Floating Droplet (scaled up 10%, uses breathing animation) */}
          <div 
            className="relative flex items-center justify-center animate-breathing-drop" 
            style={{ 
              width: 176, 
              height: 220,
              filter: theme === "light" ? "drop-shadow(0 15px 35px rgba(37,99,235,0.45))" : "drop-shadow(0 0 40px rgba(59,130,246,0.5))"
            }}
          >
            {/* Soft outer glow */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-36 h-36 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
            </div>
            
            {/* SVG Water Droplet */}
            <svg viewBox="0 0 120 160" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                {/* Main body gradient */}
                <radialGradient id="dropGrad" cx="45%" cy="40%" r="60%" fx="35%" fy="30%">
                  <stop offset="0%" stopColor="rgba(147,197,253,0.95)" />
                  <stop offset="30%" stopColor="rgba(96,165,250,0.85)" />
                  <stop offset="60%" stopColor="rgba(59,130,246,0.8)" />
                  <stop offset="100%" stopColor="rgba(29,78,216,0.95)" />
                </radialGradient>
                {/* Specular highlight */}
                <radialGradient id="dropHighlight" cx="38%" cy="30%" r="30%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </radialGradient>
                {/* Bottom water shimmer */}
                <linearGradient id="dropShimmer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(96,165,250,0)" />
                  <stop offset="100%" stopColor="rgba(96,165,250,0.3)" />
                </linearGradient>
                {/* Outer glow filter */}
                <filter id="dropGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              
              {/* Classic teardrop path */}
              <path
                d="M60 8 C60 8, 20 65, 20 95 C20 117, 38 138, 60 138 C82 138, 100 117, 100 95 C100 65, 60 8, 60 8 Z"
                fill="url(#dropGrad)"
                filter="url(#dropGlow)"
              />
              
              {/* Inner specular highlight */}
              <path
                d="M60 8 C60 8, 20 65, 20 95 C20 117, 38 138, 60 138 C82 138, 100 117, 100 95 C100 65, 60 8, 60 8 Z"
                fill="url(#dropHighlight)"
              />
              
              {/* Small bright specular dot */}
              <ellipse cx="44" cy="55" rx="8" ry="14" fill="rgba(255,255,255,0.38)" transform="rotate(-15, 44, 55)" />
              <ellipse cx="42" cy="48" rx="4" ry="6" fill="rgba(255,255,255,0.55)" transform="rotate(-15, 42, 48)" />
              
              {/* Bottom water shimmer band */}
              <clipPath id="dropClip">
                <path d="M60 8 C60 8, 20 65, 20 95 C20 117, 38 138, 60 138 C82 138, 100 117, 100 95 C100 65, 60 8, 60 8 Z" />
              </clipPath>
              <rect x="15" y="105" width="90" height="40" fill="url(#dropShimmer)" clipPath="url(#dropClip)" />
              
              {/* Subtle rim light */}
              <path
                d="M85 60 C95 78, 98 90, 95 105 C92 115, 85 125, 75 132"
                fill="none"
                stroke="rgba(147,197,253,0.3)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            
            {/* Bottom shadow */}
            <div 
              className="absolute bottom-[-10px] w-28 h-5 bg-blue-500/20 rounded-full filter blur-lg animate-pulse"
              style={{ transform: "scaleX(1.3)" }}
            />
          </div>

          {/* Loading Progress Card (Floating white glass card in Light Mode) */}
          <div 
            className={`w-full max-w-sm mt-8 rounded-[22px] p-5 backdrop-blur-md ${
              theme === "light"
                ? "bg-[#ffffff]/95 border border-[#E2E8F0] shadow-[0_20px_50px_rgba(15,23,42,0.12)] text-slate-800"
                : "glassmorphism text-white"
            }`}
          >
            <p className={`text-[10px] uppercase tracking-[0.2em] text-center mb-3 font-bold ${
              theme === "light" ? "text-slate-500" : "text-slate-400"
            }`}>
              {statusText}
            </p>
            <div className={`relative h-2 rounded-full overflow-hidden border p-[1px] ${
              theme === "light" ? "bg-slate-100 border-slate-200" : "bg-white/5 border-white/5"
            }`}>
              <div 
                className="h-full rounded-full transition-all duration-300 ease-out bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400"
                style={{
                  width: `${progress}%`,
                  boxShadow: "0 0 12px rgba(6, 182, 212, 0.4)",
                }}
              />
            </div>
            <p className={`text-xs font-black font-mono text-center mt-2 ${
              theme === "light" ? "text-blue-600" : "text-cyan-400"
            }`}>
              {progress}%
            </p>
          </div>
        </div>

        {/* Right Side Features */}
        <div className="hidden lg:flex lg:col-span-3 flex-col gap-4">
          {rightCards.map((card) => {
            const Icon = card.icon;
            const isActive = activeCard >= card.index;
            return (
              <div
                key={card.title}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-700 backdrop-blur-md ${
                  theme === "light"
                    ? isActive
                      ? `bg-[#ffffff] ${card.lightBorderClass} border-y-[#E5E7EB] border-r-[#E5E7EB] -translate-x-2 shadow-[0_8px_20px_rgba(15,23,42,0.08)] scale-105`
                      : "bg-[#ffffff]/60 border-[#E5E7EB] shadow-[0_4px_12px_rgba(15,23,42,0.03)] opacity-60 hover:opacity-90"
                    : isActive 
                      ? `bg-gradient-to-r ${card.color} ${card.borderColor} -translate-x-2 shadow-[0_0_20px_${card.glowColor}]` 
                      : "bg-white/[0.01] border-white/5 opacity-30"
                }`}
              >
                <div className={`p-2.5 rounded-lg border transition-all duration-300 ${
                  theme === "light"
                    ? "bg-slate-50 border-[#E5E7EB]"
                    : "bg-white/5 border border-white/10"
                } ${theme === "light" ? card.lightIconColor : card.iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <h4 className={`text-xs font-bold tracking-wider uppercase ${theme === "light" ? "text-slate-900" : "text-white"}`}>{card.title}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-semibold leading-tight">{card.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Footer bar */}
      <div className="w-full flex flex-col items-center gap-3 z-10 select-none">
        <div className="flex items-center justify-center gap-6 text-[10px] text-slate-500 font-bold tracking-wider">
          <span className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]" />
            SECURE
          </span>
          <span className="text-slate-350 dark:text-slate-700">|</span>
          <span className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]" />
            SCALABLE
          </span>
          <span className="text-slate-350 dark:text-slate-700">|</span>
          <span className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]" />
            RELIABLE
          </span>
          <span className="text-slate-350 dark:text-slate-700">|</span>
          <span className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]" />
            INTELLIGENT
          </span>
        </div>
        <p className="text-[10px] text-slate-550 dark:text-slate-500 tracking-[0.1em] font-bold mt-1">
          Building a Smarter & Sustainable Water Future
        </p>
      </div>

      <style jsx>{`
        @keyframes splashParticle {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.15; }
          50% { transform: translateY(-30px) scale(1.4); opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}
